import { normalizeStyle } from "../../public/print-styles/recipe.mjs";
import { validResident } from "@/lib/game/resident";
import { CHAIN_GOBLIN_KIT, LOCAL_DEMO_KITS } from "@/lib/game/demo";
import { calculateRanking, hasScoredResult, medalPoints, resultPayload as buildResultPayload } from "@/lib/game/ranking";
import { isTextFontFamily } from "@/lib/game/text-fonts";
import { kitForRoom } from "@/lib/game/asset-safety";
import { calculateRoomEconomy, DEVNET_FEE_RESERVE_LAMPORTS, settlementRecipients } from "@/lib/game/economy";
import { getRuntimeBindings } from "@/lib/server/runtime-bindings";
import { isLikelySolanaAddress, solanaRpc } from "@/lib/solana/rpc";
import { SystemInstruction, SystemProgram, Transaction } from "@solana/web3.js";
import type {
  Battle,
  BattleBundle,
  BattleMessage,
  BattlePlayer,
  BattleSettlement,
  BattleStake,
  BattleStatus,
  CanvasScene,
  CreateBattleInput,
  GuestUser,
  Kit,
  Medal,
  SeriesState,
  Submission,
  Vote,
} from "@/lib/game/types";

type DbRow = Record<string, unknown>;
let schemaPromise: Promise<unknown> | null = null;
let schemaOwner: unknown = null;

export type RoomTestSettings = {
  minimumPlayers: number;
  votingSeconds: number;
  testMode: boolean;
};

export type SharedBattle = Battle & RoomTestSettings & { kitSnapshot?: Kit | null };

export type RoomSeat = {
  battle: Battle;
  seatToken: string;
};

function db() {
  const env = getRuntimeBindings();
  if (!env.DB) throw new Error("Shared room storage is unavailable.");
  return env.DB;
}

function bucket() {
  const env = getRuntimeBindings();
  if (!env.BUCKET) throw new Error("Submission image storage is unavailable.");
  return env.BUCKET;
}

function ensureSharedSchema() {
  const database = db();
  if (schemaPromise && schemaOwner === database) return schemaPromise;
  schemaOwner = database;
  schemaPromise = database.batch([
    database.prepare("CREATE TABLE IF NOT EXISTS battles (id TEXT PRIMARY KEY NOT NULL, session_id TEXT, round_id TEXT, round_number INTEGER NOT NULL DEFAULT 1, target_wins INTEGER NOT NULL DEFAULT 2, room_code TEXT NOT NULL UNIQUE, title TEXT NOT NULL, prompt TEXT NOT NULL, duration_seconds INTEGER NOT NULL DEFAULT 180, voting_seconds INTEGER NOT NULL DEFAULT 90, max_players INTEGER NOT NULL DEFAULT 4, minimum_players INTEGER NOT NULL DEFAULT 2, kit_id TEXT NOT NULL, kit_snapshot TEXT, host_user_id TEXT NOT NULL, is_ranked INTEGER NOT NULL DEFAULT 0, is_wager INTEGER NOT NULL DEFAULT 0, test_mode INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'waiting', mutation_rule TEXT NOT NULL, starts_at TEXT, ends_at TEXT, mutation_reveals_at TEXT, voting_starts_at TEXT, voting_ends_at TEXT, reveal_at TEXT, finished_at TEXT, result_payload TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    database.prepare("CREATE TABLE IF NOT EXISTS battle_players (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, user_id TEXT NOT NULL, display_name TEXT NOT NULL, resident TEXT, seat_token_hash TEXT, ready_at TEXT, joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(battle_id, user_id))"),
    database.prepare("CREATE TABLE IF NOT EXISTS battle_messages (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, user_id TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    database.prepare("CREATE TABLE IF NOT EXISTS battle_economies (battle_id TEXT PRIMARY KEY NOT NULL REFERENCES battles(id) ON DELETE CASCADE, mode TEXT NOT NULL DEFAULT 'devnet_wager', entry_fee_lamports INTEGER NOT NULL, rake_bps INTEGER NOT NULL DEFAULT 500, escrow_address TEXT NOT NULL, settlement_status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    database.prepare("CREATE TABLE IF NOT EXISTS battle_stakes (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, user_id TEXT NOT NULL, wallet_address TEXT NOT NULL, amount_lamports INTEGER NOT NULL, tx_signature TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'confirmed', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(battle_id, user_id))"),
    database.prepare("CREATE TABLE IF NOT EXISTS battle_settlements (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL UNIQUE REFERENCES battles(id) ON DELETE CASCADE, tx_signature TEXT NOT NULL UNIQUE, gross_lamports INTEGER NOT NULL, rake_lamports INTEGER NOT NULL, payout_lamports TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    database.prepare("CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, user_id TEXT NOT NULL, round_id TEXT, canvas_scene TEXT NOT NULL, image_key TEXT NOT NULL, submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(battle_id, user_id))"),
    database.prepare("CREATE TABLE IF NOT EXISTS votes (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, voter_id TEXT NOT NULL, round_id TEXT, submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE, medal TEXT NOT NULL, points INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(battle_id, voter_id, medal))"),
    database.prepare("CREATE TABLE IF NOT EXISTS battle_drafts (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, round_id TEXT NOT NULL, user_id TEXT NOT NULL, canvas_scene TEXT NOT NULL, image_key TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(battle_id, round_id, user_id))"),
    database.prepare("CREATE TABLE IF NOT EXISTS round_results (id TEXT PRIMARY KEY NOT NULL, battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE, session_id TEXT NOT NULL, round_id TEXT NOT NULL, round_number INTEGER NOT NULL, result_payload TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(battle_id, round_id))"),
    database.prepare("CREATE INDEX IF NOT EXISTS battles_status_idx ON battles(status)"),
    database.prepare("CREATE INDEX IF NOT EXISTS battle_players_battle_idx ON battle_players(battle_id)"),
    database.prepare("CREATE INDEX IF NOT EXISTS battle_messages_battle_created_idx ON battle_messages(battle_id, created_at)"),
    database.prepare("CREATE INDEX IF NOT EXISTS battle_stakes_battle_idx ON battle_stakes(battle_id)"),
    database.prepare("CREATE INDEX IF NOT EXISTS submissions_battle_idx ON submissions(battle_id)"),
    database.prepare("CREATE INDEX IF NOT EXISTS votes_battle_idx ON votes(battle_id)"),
    database.prepare("CREATE INDEX IF NOT EXISTS battle_drafts_round_idx ON battle_drafts(battle_id, round_id)"),
    database.prepare("CREATE INDEX IF NOT EXISTS round_results_session_idx ON round_results(battle_id, session_id)"),
  ]);
  return schemaPromise;
}

function bool(value: unknown) {
  return value === true || value === 1;
}

function optionalString(value: unknown) {
  return typeof value === "string" && value ? value : null;
}

function parseJson(value: unknown) {
  if (typeof value !== "string" || !value) return null;
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function parseKit(value: unknown) {
  return parseJson(value) as Kit | null;
}

function mapBattle(row: DbRow): SharedBattle {
  return {
    id: String(row.id),
    sessionId: optionalString(row.session_id) ?? String(row.id),
    roundId: optionalString(row.round_id) ?? String(row.id),
    roundNumber: Number(row.round_number ?? 1),
    targetWins: Number(row.target_wins ?? 2),
    roomCode: String(row.room_code),
    title: String(row.title),
    prompt: String(row.prompt),
    durationSeconds: Number(row.duration_seconds),
    votingSeconds: Number(row.voting_seconds ?? 90),
    maxPlayers: Number(row.max_players),
    minimumPlayers: Number(row.minimum_players ?? 2),
    kitId: String(row.kit_id),
    kitSnapshot: parseKit(row.kit_snapshot),
    hostUserId: String(row.host_user_id),
    isRanked: bool(row.is_ranked),
    isWager: bool(row.is_wager),
    testMode: bool(row.test_mode),
    status: String(row.status) as BattleStatus,
    mutationRule: String(row.mutation_rule),
    startsAt: optionalString(row.starts_at),
    endsAt: optionalString(row.ends_at),
    mutationRevealsAt: optionalString(row.mutation_reveals_at),
    votingStartsAt: optionalString(row.voting_starts_at),
    votingEndsAt: optionalString(row.voting_ends_at),
    revealAt: optionalString(row.reveal_at),
    finishedAt: optionalString(row.finished_at),
    createdAt: String(row.created_at),
    resultPayload: parseJson(row.result_payload),
  };
}

function mapPlayer(row: DbRow): BattlePlayer {
  return {
    id: String(row.id),
    battleId: String(row.battle_id),
    userId: String(row.user_id),
    displayName: String(row.display_name),
    resident: validResident(row.resident),
    ready: Boolean(row.ready_at),
    readyAt: optionalString(row.ready_at),
    joinedAt: String(row.joined_at),
  };
}

function mapSubmission(row: DbRow): Submission {
  const roundId = optionalString(row.round_id);
  return {
    id: String(row.id),
    battleId: String(row.battle_id),
    userId: String(row.user_id),
    canvasScene: JSON.parse(String(row.canvas_scene)) as CanvasScene,
    imageUrl: `/api/game/submissions/${String(row.id)}/image?battleId=${encodeURIComponent(String(row.battle_id))}&roundId=${encodeURIComponent(roundId ?? String(row.battle_id))}&v=${encodeURIComponent(String(row.submitted_at))}`,
    submittedAt: String(row.submitted_at),
  };
}

function mapVote(row: DbRow): Vote {
  return {
    id: String(row.id),
    battleId: String(row.battle_id),
    voterId: String(row.voter_id),
    submissionId: String(row.submission_id),
    medal: String(row.medal) as Medal,
    points: Number(row.points),
    createdAt: String(row.created_at),
  };
}

function mapMessage(row: DbRow): BattleMessage {
  return {
    id: String(row.id),
    battleId: String(row.battle_id),
    userId: String(row.user_id),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

function mapStake(row: DbRow): BattleStake {
  return {
    id: String(row.id),
    battleId: String(row.battle_id),
    userId: String(row.user_id),
    walletAddress: String(row.wallet_address),
    amountLamports: Number(row.amount_lamports),
    txSignature: String(row.tx_signature),
    status: String(row.status) as BattleStake["status"],
    createdAt: String(row.created_at),
  };
}

function mapSettlement(row: DbRow): BattleSettlement {
  return {
    id: String(row.id),
    battleId: String(row.battle_id),
    txSignature: String(row.tx_signature),
    grossLamports: Number(row.gross_lamports),
    rakeLamports: Number(row.rake_lamports),
    payoutLamports: JSON.parse(String(row.payout_lamports)) as number[],
    createdAt: String(row.created_at),
  };
}

function roomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
}

function clamp(value: unknown, minimum: number, maximum: number, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, Math.round(number))) : fallback;
}

function mutationRule(kitId: string) {
  const kit = LOCAL_DEMO_KITS.find((candidate) => candidate.id === kitId) ?? CHAIN_GOBLIN_KIT;
  return kit.mutationRules[Math.floor(Math.random() * kit.mutationRules.length)] ?? "Add one reaction image.";
}

async function battleRow(idOrCode: string) {
  await ensureSharedSchema();
  const normalized = idOrCode.trim().toUpperCase();
  return await db().prepare(
    "SELECT * FROM battles WHERE id = ?1 OR room_code = ?2 LIMIT 1",
  ).bind(idOrCode, normalized).first<DbRow>();
}

async function rows(statement: string, ...bindings: unknown[]) {
  await ensureSharedSchema();
  const result = await db().prepare(statement).bind(...bindings).all<DbRow>();
  return result.results ?? [];
}

function kitForBattle(battle: SharedBattle) {
  const current = LOCAL_DEMO_KITS.find((kit) => kit.id === battle.kitId) ?? CHAIN_GOBLIN_KIT;
  const snapshot = battle.kitSnapshot;
  const base = snapshot ?? current;

  // The editor lab and every private/devnet room share one canonical material
  // catalog. Merge by file URL so older frozen room snapshots gain new assets
  // without duplicating the early troll/stickman entries under legacy IDs.
  const catalog = battle.testMode ? [...current.assets, ...CHAIN_GOBLIN_KIT.assets] : current.assets;
  const assets = new Map(base.assets.map((asset) => [asset.assetUrl ?? asset.thumbnailUrl ?? asset.id, asset]));
  catalog.forEach((asset) => assets.set(asset.assetUrl ?? asset.thumbnailUrl ?? asset.id, asset));
  const merged = {
    ...base,
    assets: [...assets.values()].sort((left, right) => left.sortOrder - right.sortOrder || left.name.localeCompare(right.name)),
    prompts: [...new Set([...base.prompts, ...current.prompts])],
    mutationRules: [...new Set([...base.mutationRules, ...current.mutationRules])],
  };
  return kitForRoom(merged, { isRanked: battle.isRanked, isWager: battle.isWager, testMode: battle.testMode });
}

function newSeatToken() {
  return `${crypto.randomUUID()}${crypto.randomUUID().replaceAll("-", "")}`;
}

async function authenticateSeat(battleId: string, seatToken: string | null | undefined) {
  if (!seatToken) throw new Error("Your room seat could not be verified. Rejoin from the original device.");
  const tokenHash = await sha256(seatToken);
  const row = await db().prepare(
    "SELECT * FROM battle_players WHERE battle_id = ?1 AND seat_token_hash = ?2 LIMIT 1",
  ).bind(battleId, tokenHash).first<DbRow>();
  if (!row) throw new Error("Your room seat could not be verified. Rejoin from the original device.");
  return mapPlayer(row);
}

export async function sharedViewerUserId(idOrCode: string, seatToken: string | null | undefined) {
  if (!seatToken) return null;
  const row = await battleRow(idOrCode);
  if (!row) return null;
  try {
    return (await authenticateSeat(String(row.id), seatToken)).userId;
  } catch {
    return null;
  }
}

function finite(value: unknown, minimum: number, maximum: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum;
}

export function validateSharedScene(scene: CanvasScene, kit: Kit) {
  if (scene.version !== 1 || scene.width !== 1080 || scene.height !== 1080) return "Canvas dimensions are invalid.";
  if (!Array.isArray(scene.nodes) || scene.nodes.length > 80) return "Canvas has too many layers.";
  try {
    if (scene.style !== undefined) normalizeStyle(scene.style);
    for (const node of scene.nodes) if (node?.style !== undefined) normalizeStyle(node.style);
  } catch {
    return "Print style is invalid.";
  }
  const assets = new Map(kit.assets.map((asset) => [asset.id, asset]));
  for (const node of scene.nodes) {
    if (!node || typeof node.id !== "string" || !finite(node.x, -2160, 3240) || !finite(node.y, -2160, 3240)) {
      return "Canvas contains an invalid layer.";
    }
    if (!finite(node.rotation, -3600, 3600)) return "Canvas rotation is invalid.";
    if (node.type === "text") {
      if (typeof node.text !== "string" || node.text.length > 240 || !finite(node.fontSize, 8, 300)) return "Text layer is invalid.";
      if (node.fontFamily !== undefined && !isTextFontFamily(node.fontFamily)) return "Text font is invalid.";
      continue;
    }
    if (node.type !== "asset" || !node.materialAssetId) return "Every image must come from the shared kit.";
    const asset = assets.get(node.materialAssetId);
    if (!asset || asset.assetUrl !== node.assetUrl) return "Canvas contains an image outside this round's shared kit.";
    if (!finite(node.width, 1, 4320) || !finite(node.height, 1, 4320)) return "Image layer dimensions are invalid.";
  }
  if (scene.strokes && (!Array.isArray(scene.strokes) || scene.strokes.length > 160)) return "Canvas has too many brush strokes.";
  for (const stroke of scene.strokes ?? []) {
    if (!stroke || typeof stroke.id !== "string" || !/^#[0-9a-f]{6}$/i.test(stroke.color) || !finite(stroke.size, 1, 120)) {
      return "Brush stroke is invalid.";
    }
    if (!Array.isArray(stroke.points) || stroke.points.length < 2 || stroke.points.length > 20_000 || stroke.points.some((point) => !finite(point, -2160, 3240))) {
      return "Brush stroke path is invalid.";
    }
  }
  return null;
}

function sceneHasContent(scene: CanvasScene) {
  return scene.nodes.length > 0 || (scene.strokes?.length ?? 0) > 0;
}

async function seriesState(battle: SharedBattle, players: BattlePlayer[]): Promise<SeriesState> {
  const resultRows = await rows(
    "SELECT result_payload FROM round_results WHERE battle_id = ?1 AND session_id = ?2 ORDER BY round_number",
    battle.id,
    battle.sessionId ?? battle.id,
  );
  const wins = new Map(players.map((player) => [player.userId, 0]));
  for (const row of resultRows) {
    const payload = parseJson(row.result_payload);
    if (payload?.resultType !== "winner") continue;
    const winnerUserIds = Array.isArray(payload.winnerUserIds) ? payload.winnerUserIds : [];
    const winner = typeof winnerUserIds[0] === "string" ? winnerUserIds[0] : null;
    if (winner) wins.set(winner, (wins.get(winner) ?? 0) + 1);
  }
  const scores = players
    .map((player) => ({ displayName: player.displayName, userId: player.userId, wins: wins.get(player.userId) ?? 0 }))
    .sort((left, right) => right.wins - left.wins || left.displayName.localeCompare(right.displayName));
  return {
    championUserId: scores.find((score) => score.wins >= (battle.targetWins ?? 2))?.userId ?? null,
    roundsPlayed: resultRows.length,
    scores,
    sessionId: battle.sessionId ?? battle.id,
    targetWins: battle.targetWins ?? 2,
  };
}

async function counts(battle: SharedBattle) {
  const [playerRows, submissionRows, voteRows] = await Promise.all([
    rows("SELECT user_id FROM battle_players WHERE battle_id = ?1", battle.id),
    rows("SELECT user_id FROM submissions WHERE battle_id = ?1 AND (round_id = ?2 OR round_id IS NULL)", battle.id, battle.roundId ?? battle.id),
    rows("SELECT DISTINCT voter_id FROM votes WHERE battle_id = ?1 AND (round_id = ?2 OR round_id IS NULL)", battle.id, battle.roundId ?? battle.id),
  ]);
  return {
    players: new Set(playerRows.map((row) => String(row.user_id))).size,
    submissions: submissionRows.length,
    eligibleVoters: new Set(submissionRows.map((row) => String(row.user_id))).size,
    voters: new Set(voteRows.map((row) => String(row.voter_id))).size,
  };
}

async function submitSavedDrafts(battle: SharedBattle) {
  const roundId = battle.roundId ?? battle.id;
  const draftRows = await rows(
    "SELECT * FROM battle_drafts WHERE battle_id = ?1 AND round_id = ?2",
    battle.id,
    roundId,
  );
  for (const draft of draftRows) {
    const scene = JSON.parse(String(draft.canvas_scene)) as CanvasScene;
    if (!sceneHasContent(scene) || validateSharedScene(scene, kitForBattle(battle))) continue;
    const existing = await db().prepare(
      "SELECT id FROM submissions WHERE battle_id = ?1 AND user_id = ?2",
    ).bind(battle.id, draft.user_id).first<DbRow>();
    if (existing) continue;
    const object = await bucket().get(String(draft.image_key));
    if (!object?.body) continue;
    const submissionId = (await sha256(`${battle.id}:${roundId}:${String(draft.user_id)}`)).slice(0, 36);
    const imageKey = `rooms/${battle.id}/rounds/${roundId}/submissions/${submissionId}.png`;
    const imageBytes = new Uint8Array(await new Response(object.body).arrayBuffer());
    await bucket().put(imageKey, imageBytes, { httpMetadata: { contentType: "image/png" } });
    await db().prepare(
      "INSERT OR IGNORE INTO submissions (id, battle_id, user_id, round_id, canvas_scene, image_key, submitted_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
    ).bind(submissionId, battle.id, draft.user_id, roundId, JSON.stringify(scene), imageKey, new Date().toISOString()).run();
  }
}

async function updatePhase(battle: SharedBattle) {
  const now = Date.now();
  let status = battle.status;
  let endsAt = battle.endsAt;
  let votingStartsAt = battle.votingStartsAt;
  let votingEndsAt = battle.votingEndsAt;
  let revealAt = battle.revealAt;
  let finishedAt = battle.finishedAt;
  const start = battle.startsAt ? new Date(battle.startsAt).getTime() : null;
  const mutation = battle.mutationRevealsAt ? new Date(battle.mutationRevealsAt).getTime() : null;
  const end = battle.endsAt ? new Date(battle.endsAt).getTime() : null;

  if (status === "countdown" && start !== null && now >= start) status = "creating";
  if (status === "creating" && mutation !== null && now >= mutation) status = "mutation_revealed";
  if (status === "creating" || status === "mutation_revealed" || status === "submitting_locked") {
    let tally = await counts(battle);
    const allSubmissionsIn = tally.players > 0 && tally.submissions >= tally.players;
    const creationExpired = end !== null && now >= end;
    const shouldCompleteCreation = allSubmissionsIn || creationExpired || status === "submitting_locked";
    if (shouldCompleteCreation) {
      if (creationExpired || status === "submitting_locked") {
        await submitSavedDrafts(battle);
        tally = await counts(battle);
      }
      if (allSubmissionsIn && !creationExpired) endsAt = new Date(now).toISOString();
      if (tally.submissions < 2) {
        status = "reveal";
        revealAt = new Date(now).toISOString();
        votingStartsAt = null;
        votingEndsAt = null;
      } else {
        status = "voting";
        votingStartsAt = new Date(now).toISOString();
        votingEndsAt = new Date(now + battle.votingSeconds * 1000).toISOString();
      }
    }
  }
  if (status === "voting") {
    const tally = await counts(battle);
    const allVotesIn = tally.eligibleVoters > 0 && tally.voters >= tally.eligibleVoters;
    const voteEnd = votingEndsAt ? new Date(votingEndsAt).getTime() : null;
    if (allVotesIn || (voteEnd !== null && now >= voteEnd)) {
      status = "reveal";
      if (allVotesIn) votingEndsAt = new Date(now).toISOString();
      revealAt = new Date(now).toISOString();
    }
  }
  const reveal = revealAt ? new Date(revealAt).getTime() : null;
  if (status === "reveal" && reveal !== null && now >= reveal + 4000) {
    status = "finished";
    finishedAt = new Date(now).toISOString();
  }

  if (
    status !== battle.status ||
    endsAt !== battle.endsAt ||
    votingStartsAt !== battle.votingStartsAt ||
    votingEndsAt !== battle.votingEndsAt ||
    revealAt !== battle.revealAt ||
    finishedAt !== battle.finishedAt
  ) {
    await db().prepare(
      "UPDATE battles SET status = ?1, ends_at = ?2, voting_starts_at = ?3, voting_ends_at = ?4, reveal_at = ?5, finished_at = ?6, updated_at = CURRENT_TIMESTAMP WHERE id = ?7",
    ).bind(status, endsAt, votingStartsAt, votingEndsAt, revealAt, finishedAt, battle.id).run();
  }
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function lockRoundResult(bundle: BattleBundle) {
  if (bundle.battle.resultPayload || !["reveal", "finished"].includes(bundle.battle.status)) return bundle;
  const lockedAt = new Date().toISOString();
  const base = buildResultPayload(bundle);
  const ranking = calculateRanking(bundle);
  const scored = hasScoredResult(bundle);
  const leading = ranking[0];
  const leaders = bundle.battle.isWager && leading
    ? [leading]
    : leading
    ? ranking.filter((entry) =>
      entry.points === leading.points &&
      entry.medals.gold === leading.medals.gold &&
      entry.medals.silver === leading.medals.silver &&
      entry.medals.bronze === leading.medals.bronze)
    : [];
  const ballotCount = new Set(bundle.votes.map((vote) => vote.voterId)).size;
  const commitment = await sha256(JSON.stringify({ ...base, lockedAt }));
  const payload = {
    ...base,
    sessionId: bundle.battle.sessionId ?? bundle.battle.id,
    roundId: bundle.battle.roundId ?? bundle.battle.id,
    roundNumber: bundle.battle.roundNumber ?? 1,
    lockedAt,
    commitment,
    commitmentAlgorithm: "sha256",
    chainStatus: "not_anchored",
    resultType: !scored ? "insufficient" : leaders.length > 1 ? "tie" : "winner",
    winnerSubmissionIds: scored ? leaders.map((entry) => entry.submission.id) : [],
    winnerUserIds: scored ? leaders.map((entry) => entry.submission.userId) : [],
    submissionCount: bundle.submissions.length,
    eligibleVoterCount: new Set(bundle.submissions.map((submission) => submission.userId)).size,
    ballotCount,
    medalCount: bundle.votes.length,
    votingStartedAt: bundle.battle.votingStartsAt,
    votingEndedAt: bundle.battle.votingEndsAt,
  };
  await db().batch([
    db().prepare(
      "INSERT OR IGNORE INTO round_results (id, battle_id, session_id, round_id, round_number, result_payload, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
    ).bind(
      crypto.randomUUID(),
      bundle.battle.id,
      bundle.battle.sessionId ?? bundle.battle.id,
      bundle.battle.roundId ?? bundle.battle.id,
      bundle.battle.roundNumber ?? 1,
      JSON.stringify(payload),
      lockedAt,
    ),
    db().prepare(
      "UPDATE battles SET result_payload = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2 AND result_payload IS NULL",
    ).bind(JSON.stringify(payload), bundle.battle.id),
  ]);
  const stored = await db().prepare("SELECT result_payload FROM battles WHERE id = ?1").bind(bundle.battle.id).first<DbRow>();
  return {
    ...bundle,
    battle: {
      ...bundle.battle,
      resultPayload: parseJson(stored?.result_payload) ?? payload,
    },
  };
}

export async function loadSharedBundle(idOrCode: string): Promise<BattleBundle | null> {
  let row = await battleRow(idOrCode);
  if (!row) return null;
  await updatePhase(mapBattle(row));
  row = await battleRow(idOrCode);
  if (!row) return null;
  let battle = mapBattle(row);
  const roundId = battle.roundId ?? battle.id;
  const [playerRows, submissionRows, voteRows, messageRows, economyRow, stakeRows, settlementRow] = await Promise.all([
    rows("SELECT * FROM battle_players WHERE battle_id = ?1 ORDER BY joined_at", battle.id),
    rows("SELECT * FROM submissions WHERE battle_id = ?1 AND (round_id = ?2 OR round_id IS NULL) ORDER BY submitted_at", battle.id, roundId),
    rows("SELECT * FROM votes WHERE battle_id = ?1 AND (round_id = ?2 OR round_id IS NULL) ORDER BY created_at", battle.id, roundId),
    rows("SELECT * FROM battle_messages WHERE battle_id = ?1 ORDER BY created_at DESC LIMIT 100", battle.id),
    db().prepare("SELECT * FROM battle_economies WHERE battle_id = ?1 LIMIT 1").bind(battle.id).first<DbRow>(),
    rows("SELECT * FROM battle_stakes WHERE battle_id = ?1 ORDER BY created_at", battle.id),
    db().prepare("SELECT * FROM battle_settlements WHERE battle_id = ?1 LIMIT 1").bind(battle.id).first<DbRow>(),
  ]);
  if (economyRow) {
    battle = {
      ...battle,
      economyMode: "devnet_wager",
      entryFeeLamports: Number(economyRow.entry_fee_lamports),
      rakeBps: Number(economyRow.rake_bps),
      escrowAddress: String(economyRow.escrow_address),
      settlementStatus: String(economyRow.settlement_status) as Battle["settlementStatus"],
    };
  }
  const players = playerRows.map(mapPlayer);
  const bundle: BattleBundle = {
    battle,
    kit: kitForBattle(battle),
    players,
    submissions: submissionRows.map(mapSubmission),
    votes: voteRows.map(mapVote),
    messages: messageRows.map(mapMessage).reverse(),
    stakes: stakeRows.map(mapStake),
    settlement: settlementRow ? mapSettlement(settlementRow) : null,
  };
  const locked = await lockRoundResult(bundle);
  return { ...locked, series: await seriesState(battle, players) };
}

export async function listSharedBundles(status: "open" | "finished") {
  const statusList = status === "open"
    ? "'waiting','countdown','creating','mutation_revealed','submitting_locked','voting'"
    : "'reveal','finished'";
  const records = await rows(`SELECT room_code FROM battles WHERE status IN (${statusList}) ORDER BY created_at DESC LIMIT 24`);
  const bundles = await Promise.all(records.map((record) => loadSharedBundle(String(record.room_code))));
  return bundles.filter((bundle): bundle is BattleBundle => Boolean(bundle));
}

export async function createSharedRoom(input: CreateBattleInput & Partial<RoomTestSettings>, user: GuestUser) {
  await ensureSharedSchema();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const roundId = crypto.randomUUID();
  const seatToken = newSeatToken();
  const seatTokenHash = await sha256(seatToken);
  let code = roomCode();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const existing = await db().prepare("SELECT id FROM battles WHERE room_code = ?1").bind(code).first();
    if (!existing) break;
    code = roomCode();
  }
  const durationSeconds = clamp(input.durationSeconds, 30, 600, 180);
  const votingSeconds = clamp(input.votingSeconds, 20, 180, 90);
  const isWager = Boolean(input.isWager);
  const maxPlayers = isWager ? 4 : clamp(input.maxPlayers, 2, 8, 4);
  const minimumPlayers = clamp(input.minimumPlayers, 2, maxPlayers, isWager ? 4 : 2);
  const sourceKit = LOCAL_DEMO_KITS.find((candidate) => candidate.id === input.kitId) ?? CHAIN_GOBLIN_KIT;
  const kit = kitForRoom(sourceKit, {
    isRanked: Boolean(input.isRanked),
    isWager,
    testMode: input.testMode !== false,
  });
  const entryFeeLamports = clamp(input.entryFeeLamports, 1_000_000, 10_000_000_000, 100_000_000);
  const rakeBps = clamp(input.rakeBps, 0, 2_000, 500);
  if (isWager && (!input.escrowAddress || !isLikelySolanaAddress(input.escrowAddress))) {
    throw new Error("A valid devnet escrow address is required.");
  }
  const statements = [
    db().prepare(
      "INSERT INTO battles (id, session_id, round_id, round_number, target_wins, room_code, title, prompt, duration_seconds, voting_seconds, max_players, minimum_players, kit_id, kit_snapshot, host_user_id, is_ranked, is_wager, test_mode, status, mutation_rule, created_at, updated_at) VALUES (?1, ?2, ?3, 1, 2, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, 'waiting', ?17, ?18, ?18)",
    ).bind(
      id,
      sessionId,
      roundId,
      code,
      input.title.trim().slice(0, 80) || "Private Meme Surgery",
      input.prompt.trim().slice(0, 240) || "Make the internet look medically unwell.",
      durationSeconds,
      votingSeconds,
      maxPlayers,
      minimumPlayers,
      input.kitId,
      JSON.stringify(kit),
      user.id,
      Boolean(input.isRanked) ? 1 : 0,
      isWager ? 1 : 0,
      input.testMode === false ? 0 : 1,
      mutationRule(input.kitId),
      now,
    ),
    db().prepare(
      "INSERT INTO battle_players (id, battle_id, user_id, display_name, seat_token_hash, ready_at, joined_at, resident) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, ?7)",
    ).bind(crypto.randomUUID(), id, user.id, user.displayName.slice(0, 30), seatTokenHash, now, validResident(user.resident)),
  ];
  if (isWager) {
    statements.push(db().prepare(
      "INSERT INTO battle_economies (battle_id, mode, entry_fee_lamports, rake_bps, escrow_address, settlement_status, created_at) VALUES (?1, 'devnet_wager', ?2, ?3, ?4, 'pending', ?5)",
    ).bind(id, entryFeeLamports, rakeBps, input.escrowAddress, now));
  }
  await db().batch(statements);
  const bundle = await loadSharedBundle(id);
  if (!bundle) throw new Error("Room creation failed.");
  return { battle: bundle.battle, seatToken } satisfies RoomSeat;
}

export async function joinSharedRoom(idOrCode: string, user: GuestUser) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room code not found.");
  const seatToken = newSeatToken();
  const seatTokenHash = await sha256(seatToken);
  const existing = bundle.players.find((player) => player.userId === user.id);
  if (existing) {
    if (bundle.battle.status !== "waiting") throw new Error("This seat is already in an active round. Reopen it on the original device.");
    await db().prepare(
      "UPDATE battle_players SET display_name = ?1, seat_token_hash = ?2 WHERE battle_id = ?3 AND user_id = ?4",
    ).bind(user.displayName.slice(0, 30), seatTokenHash, bundle.battle.id, user.id).run();
    return { battle: bundle.battle, seatToken } satisfies RoomSeat;
  }
  if (bundle.battle.status !== "waiting") throw new Error("This round has already started.");
  if (bundle.players.length >= bundle.battle.maxPlayers) throw new Error("This room is full.");
  await db().prepare(
    "INSERT INTO battle_players (id, battle_id, user_id, display_name, seat_token_hash, ready_at, joined_at, resident) VALUES (?1, ?2, ?3, ?4, ?5, NULL, ?6, ?7)",
  ).bind(crypto.randomUUID(), bundle.battle.id, user.id, user.displayName.slice(0, 30), seatTokenHash, new Date().toISOString(), validResident(user.resident)).run();
  return { battle: bundle.battle, seatToken } satisfies RoomSeat;
}

export async function postSharedMessage(idOrCode: string, seatToken: string, body: string) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  const message = body.replace(/\s+/g, " ").trim().slice(0, 280);
  if (!message) throw new Error("Write a message first.");
  const createdAt = new Date().toISOString();
  const id = crypto.randomUUID();
  await db().prepare(
    "INSERT INTO battle_messages (id, battle_id, user_id, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
  ).bind(id, bundle.battle.id, player.userId, message, createdAt).run();
  return { id, battleId: bundle.battle.id, userId: player.userId, body: message, createdAt } satisfies BattleMessage;
}

function requireHost(battle: Battle, player: BattlePlayer) {
  if (battle.hostUserId !== player.userId) throw new Error("Only the room host can use these controls.");
}

export async function setSharedReady(idOrCode: string, seatToken: string, ready: boolean) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  if (bundle.battle.status !== "waiting") throw new Error("Ready status is locked after the countdown starts.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  await db().prepare(
    "UPDATE battle_players SET ready_at = ?1 WHERE battle_id = ?2 AND user_id = ?3",
  ).bind(ready ? new Date().toISOString() : null, bundle.battle.id, player.userId).run();
}

export async function startSharedRoom(idOrCode: string, seatToken: string) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  requireHost(bundle.battle, player);
  const minimum = (bundle.battle as SharedBattle).minimumPlayers ?? 2;
  const readyPlayers = bundle.players.filter((candidate) => candidate.ready);
  if (readyPlayers.length < minimum) throw new Error(`Waiting for ${minimum - readyPlayers.length} more ready player(s).`);
  if (readyPlayers.length !== bundle.players.length) throw new Error("Every seated player must be ready before the host starts.");
  if (bundle.battle.isWager) {
    const funded = new Set((bundle.stakes ?? []).filter((stake) => stake.status === "confirmed").map((stake) => stake.userId));
    const missing = bundle.players.filter((candidate) => !funded.has(candidate.userId));
    if (missing.length) throw new Error(`Waiting for ${missing.length} devnet stake${missing.length === 1 ? "" : "s"}.`);
  }
  if (bundle.battle.status !== "waiting") throw new Error("This round already started.");
  const starts = Date.now() + 5000;
  await db().prepare(
    "UPDATE battles SET status = 'countdown', starts_at = ?1, mutation_reveals_at = ?2, ends_at = ?3, voting_starts_at = NULL, voting_ends_at = NULL, reveal_at = NULL, finished_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?4",
  ).bind(
    new Date(starts).toISOString(),
    new Date(starts + Math.ceil(bundle.battle.durationSeconds / 2) * 1000).toISOString(),
    new Date(starts + bundle.battle.durationSeconds * 1000).toISOString(),
    bundle.battle.id,
  ).run();
}

type ParsedDevnetTransaction = {
  meta?: { err?: unknown } | null;
  transaction?: {
    signatures?: string[];
    message?: {
      instructions?: Array<{
        program?: string;
        parsed?: { type?: string; info?: { source?: string; destination?: string; lamports?: number } };
      }>;
    };
  };
};

function base58Encode(bytes: Uint8Array) {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const digits = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let index = 0; index < digits.length; index += 1) {
      carry += digits[index] * 256;
      digits[index] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let encoded = "";
  for (const byte of bytes) {
    if (byte !== 0) break;
    encoded += alphabet[0];
  }
  for (let index = digits.length - 1; index >= 0; index -= 1) encoded += alphabet[digits[index]];
  return encoded;
}

function signedDevnetProofTransfers(rawTransaction: string, txSignature: string) {
  if (!rawTransaction || rawTransaction.length > 12_000) throw new Error("Signed devnet proof is invalid.");
  const bytes = Uint8Array.from(atob(rawTransaction), (character) => character.charCodeAt(0));
  const transaction = Transaction.from(bytes);
  if (!transaction.signature || !transaction.verifySignatures()) throw new Error("Signed devnet proof could not be verified.");
  if (base58Encode(transaction.signature) !== txSignature) throw new Error("Signed devnet proof does not match the transaction signature.");
  const transfers = transaction.instructions.flatMap((instruction) => {
    if (!instruction.programId.equals(SystemProgram.programId)) return [];
    try {
      if (SystemInstruction.decodeInstructionType(instruction) !== "Transfer") return [];
      const decoded = SystemInstruction.decodeTransfer(instruction);
      return [{ source: decoded.fromPubkey.toBase58(), destination: decoded.toPubkey.toBase58(), lamports: Number(decoded.lamports) }];
    } catch {
      return [];
    }
  });
  if (!transfers.length) throw new Error("No native SOL transfer was found in the signed devnet proof.");
  return transfers;
}

async function verifiedDevnetTransfers(txSignature: string, rawTransaction?: string) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(txSignature)) throw new Error("Devnet transaction signature is invalid.");
  if (rawTransaction) return signedDevnetProofTransfers(rawTransaction, txSignature);
  const transaction = await solanaRpc<ParsedDevnetTransaction | null>("getTransaction", [
    txSignature,
    { commitment: "confirmed", encoding: "jsonParsed", maxSupportedTransactionVersion: 0 },
  ]);
  if (!transaction) throw new Error("Devnet transaction is not confirmed yet. Wait a moment and retry.");
  if (transaction.meta?.err) throw new Error("The devnet transaction failed on-chain.");
  const transfers = (transaction.transaction?.message?.instructions ?? []).flatMap((instruction) => {
    const info = instruction.parsed?.info;
    if (instruction.program !== "system" || instruction.parsed?.type !== "transfer" || !info?.source || !info.destination || !Number.isFinite(info.lamports)) return [];
    return [{ source: info.source, destination: info.destination, lamports: Number(info.lamports) }];
  });
  if (!transfers.length) throw new Error("No native SOL transfer was found in this devnet transaction.");
  return transfers;
}

export async function recordSharedDevnetStake(
  idOrCode: string,
  seatToken: string,
  input: { walletAddress: string; txSignature: string; rawTransaction?: string },
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  if (!bundle.battle.isWager || bundle.battle.economyMode !== "devnet_wager") throw new Error("This is not a devnet wager room.");
  if (bundle.battle.status !== "waiting") throw new Error("Funding is closed after the room starts.");
  if (!isLikelySolanaAddress(input.walletAddress)) throw new Error("Wallet address is invalid.");
  if (!bundle.battle.escrowAddress || !bundle.battle.entryFeeLamports) throw new Error("Room escrow is not configured.");
  if ((bundle.stakes ?? []).some((stake) => stake.userId === player.userId)) throw new Error("This seat is already funded.");
  const transfers = await verifiedDevnetTransfers(input.txSignature, input.rawTransaction);
  const deposited = transfers
    .filter((transfer) => transfer.source === input.walletAddress && transfer.destination === bundle.battle.escrowAddress)
    .reduce((sum, transfer) => sum + transfer.lamports, 0);
  if (deposited !== bundle.battle.entryFeeLamports) throw new Error("The confirmed transfer does not match this room's entry amount and escrow.");
  await db().prepare(
    "INSERT INTO battle_stakes (id, battle_id, user_id, wallet_address, amount_lamports, tx_signature, status, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'confirmed', ?7)",
  ).bind(crypto.randomUUID(), bundle.battle.id, player.userId, input.walletAddress, deposited, input.txSignature, new Date().toISOString()).run();
  return loadSharedBundle(bundle.battle.id);
}

export async function recordSharedDevnetSettlement(
  idOrCode: string,
  seatToken: string,
  txSignature: string,
  rawTransaction?: string,
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  requireHost(bundle.battle, player);
  if (!bundle.battle.isWager || bundle.battle.economyMode !== "devnet_wager") throw new Error("This is not a devnet wager room.");
  if (bundle.battle.status !== "finished") throw new Error("Finish the round before settling the pot.");
  if (bundle.settlement) return bundle;
  if (!bundle.battle.escrowAddress) throw new Error("Room escrow is missing.");
  const ranking = calculateRanking(bundle);
  const recipients = settlementRecipients(bundle, ranking);
  const economy = calculateRoomEconomy(bundle.battle.entryFeeLamports ?? 0, (bundle.stakes ?? []).length, bundle.battle.rakeBps ?? 0);
  if (recipients.length !== economy.payouts.length || recipients.some((recipient) => !recipient.walletAddress)) throw new Error("Every payout wallet must be funded before settlement.");
  const hostWallet = (bundle.stakes ?? []).find((stake) => stake.userId === bundle.battle.hostUserId)?.walletAddress;
  if (!hostWallet) throw new Error("The host treasury wallet is missing.");
  const expected = new Map<string, number>();
  recipients.forEach((recipient) => expected.set(recipient.walletAddress!, (expected.get(recipient.walletAddress!) ?? 0) + recipient.amountLamports));
  if (economy.rakeLamports > DEVNET_FEE_RESERVE_LAMPORTS) {
    expected.set(hostWallet, (expected.get(hostWallet) ?? 0) + economy.rakeLamports - DEVNET_FEE_RESERVE_LAMPORTS);
  }
  const transfers = await verifiedDevnetTransfers(txSignature, rawTransaction);
  const actual = new Map<string, number>();
  transfers.filter((transfer) => transfer.source === bundle.battle.escrowAddress).forEach((transfer) => {
    actual.set(transfer.destination, (actual.get(transfer.destination) ?? 0) + transfer.lamports);
  });
  for (const [walletAddress, lamports] of expected) {
    if (actual.get(walletAddress) !== lamports) throw new Error("Settlement transfers do not match the locked payout ledger.");
  }
  await db().batch([
    db().prepare(
      "INSERT INTO battle_settlements (id, battle_id, tx_signature, gross_lamports, rake_lamports, payout_lamports, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
    ).bind(crypto.randomUUID(), bundle.battle.id, txSignature, economy.grossLamports, economy.rakeLamports, JSON.stringify(economy.payouts), new Date().toISOString()),
    db().prepare("UPDATE battle_economies SET settlement_status = 'settled' WHERE battle_id = ?1").bind(bundle.battle.id),
    db().prepare("UPDATE battle_stakes SET status = 'paid' WHERE battle_id = ?1").bind(bundle.battle.id),
  ]);
  return loadSharedBundle(bundle.battle.id);
}

export async function updateSharedRoomSettings(
  idOrCode: string,
  seatToken: string,
  settings: Partial<RoomTestSettings & Pick<Battle, "durationSeconds" | "maxPlayers" | "prompt">>,
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  requireHost(bundle.battle, player);
  if (bundle.battle.status !== "waiting") throw new Error("Reset the room before changing match settings.");
  const maxPlayers = clamp(settings.maxPlayers, 2, 8, bundle.battle.maxPlayers);
  const minimumPlayers = clamp(settings.minimumPlayers, 2, maxPlayers, (bundle.battle as SharedBattle).minimumPlayers ?? 2);
  await db().prepare(
    "UPDATE battles SET duration_seconds = ?1, voting_seconds = ?2, max_players = ?3, minimum_players = ?4, test_mode = ?5, prompt = ?6, updated_at = CURRENT_TIMESTAMP WHERE id = ?7",
  ).bind(
    clamp(settings.durationSeconds, 30, 600, bundle.battle.durationSeconds),
    clamp(settings.votingSeconds, 20, 180, (bundle.battle as SharedBattle).votingSeconds ?? 90),
    maxPlayers,
    minimumPlayers,
    settings.testMode === false ? 0 : 1,
    (settings.prompt ?? bundle.battle.prompt).trim().slice(0, 240),
    bundle.battle.id,
  ).run();
}

export async function forceSharedRoomPhase(
  idOrCode: string,
  seatToken: string,
  target: "extend" | "end" | "end-voting",
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  requireHost(bundle.battle, player);
  const now = Date.now();
  if (target === "extend") {
    if (!["creating", "mutation_revealed"].includes(bundle.battle.status)) throw new Error("Creation is not active.");
    const currentEnd = bundle.battle.endsAt ? new Date(bundle.battle.endsAt).getTime() : now;
    await db().prepare("UPDATE battles SET ends_at = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2").bind(
      new Date(Math.max(now, currentEnd) + 120_000).toISOString(),
      bundle.battle.id,
    ).run();
    return;
  }
  if (target === "end") {
    if (!["creating", "mutation_revealed", "countdown"].includes(bundle.battle.status)) throw new Error("Creation is not active.");
    await db().prepare(
      "UPDATE battles SET status = 'submitting_locked', ends_at = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2",
    ).bind(new Date(now - 1000).toISOString(), bundle.battle.id).run();
    await loadSharedBundle(bundle.battle.id);
    return;
  }
  if (bundle.battle.status !== "voting") throw new Error("Voting is not active.");
  await db().prepare(
    "UPDATE battles SET voting_ends_at = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2",
  ).bind(new Date(now - 1000).toISOString(), bundle.battle.id).run();
  await loadSharedBundle(bundle.battle.id);
}

function nextPrompt(kit: Kit, current: string) {
  const alternatives = kit.prompts.filter((prompt) => prompt !== current);
  return alternatives[Math.floor(Math.random() * alternatives.length)] ?? kit.prompts[0] ?? current;
}

export async function rematchSharedRoom(idOrCode: string, seatToken: string) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  requireHost(bundle.battle, player);
  if (bundle.battle.isWager) throw new Error("Devnet wager rooms settle once. Create a new funded room for the next match.");
  if (bundle.battle.status !== "finished") throw new Error("Finish the current round before starting another.");
  const draftRows = await rows("SELECT image_key FROM battle_drafts WHERE battle_id = ?1", bundle.battle.id);
  await Promise.all(draftRows.map((row) => bucket().delete(String(row.image_key))));
  const newSeries = Boolean(bundle.series?.championUserId);
  const sessionId = newSeries ? crypto.randomUUID() : bundle.battle.sessionId ?? bundle.battle.id;
  const roundNumber = newSeries ? 1 : (bundle.battle.roundNumber ?? 1) + 1;
  const roundId = crypto.randomUUID();
  const kit = bundle.kit;
  await db().batch([
    db().prepare("DELETE FROM votes WHERE battle_id = ?1").bind(bundle.battle.id),
    db().prepare("DELETE FROM submissions WHERE battle_id = ?1").bind(bundle.battle.id),
    db().prepare("DELETE FROM battle_drafts WHERE battle_id = ?1").bind(bundle.battle.id),
    db().prepare("UPDATE battle_players SET ready_at = NULL WHERE battle_id = ?1").bind(bundle.battle.id),
    db().prepare(
      "UPDATE battles SET session_id = ?1, round_id = ?2, round_number = ?3, prompt = ?4, mutation_rule = ?5, status = 'waiting', starts_at = NULL, ends_at = NULL, mutation_reveals_at = NULL, voting_starts_at = NULL, voting_ends_at = NULL, reveal_at = NULL, finished_at = NULL, result_payload = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?6",
    ).bind(sessionId, roundId, roundNumber, nextPrompt(kit, bundle.battle.prompt), mutationRule(kit.id), bundle.battle.id),
  ]);
}

function decodeDataUrl(dataUrl: string) {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([\s\S]+)$/.exec(dataUrl);
  if (!match) throw new Error("Submission image format is invalid.");
  const bytes = Uint8Array.from(atob(match[2]), (character) => character.charCodeAt(0));
  if (bytes.byteLength > 5_000_000) throw new Error("Submission image is too large.");
  return { bytes, contentType: match[1] };
}

export async function loadSharedDraft(idOrCode: string, seatToken: string) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  const row = await db().prepare(
    "SELECT canvas_scene, updated_at FROM battle_drafts WHERE battle_id = ?1 AND round_id = ?2 AND user_id = ?3 LIMIT 1",
  ).bind(bundle.battle.id, bundle.battle.roundId ?? bundle.battle.id, player.userId).first<DbRow>();
  return row ? { scene: JSON.parse(String(row.canvas_scene)) as CanvasScene, updatedAt: String(row.updated_at) } : null;
}

export async function saveSharedDraft(
  idOrCode: string,
  seatToken: string,
  scene: CanvasScene,
  pngDataUrl: string,
  expectedRoundId?: string,
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  if (expectedRoundId !== undefined && expectedRoundId !== (bundle.battle.roundId ?? bundle.battle.id)) throw new Error("Draft belongs to a previous round.");
  if (!["creating", "mutation_revealed"].includes(bundle.battle.status)) throw new Error("Draft saving is closed.");
  if (!bundle.battle.endsAt || Date.now() >= new Date(bundle.battle.endsAt).getTime()) throw new Error("Draft saving is closed.");
  const validationError = validateSharedScene(scene, bundle.kit);
  if (validationError) throw new Error(validationError);
  if (!sceneHasContent(scene)) throw new Error("Add something before saving a draft.");
  const { bytes, contentType } = decodeDataUrl(pngDataUrl);
  const roundId = bundle.battle.roundId ?? bundle.battle.id;
  const imageKey = `rooms/${bundle.battle.id}/rounds/${roundId}/drafts/${player.userId}.png`;
  await bucket().put(imageKey, bytes, { httpMetadata: { contentType } });
  await db().prepare(
    "INSERT INTO battle_drafts (id, battle_id, round_id, user_id, canvas_scene, image_key, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(battle_id, round_id, user_id) DO UPDATE SET canvas_scene = excluded.canvas_scene, image_key = excluded.image_key, updated_at = excluded.updated_at",
  ).bind(crypto.randomUUID(), bundle.battle.id, roundId, player.userId, JSON.stringify(scene), imageKey, new Date().toISOString()).run();
}

export async function submitSharedEntry(
  idOrCode: string,
  seatToken: string,
  scene: CanvasScene,
  pngDataUrl: string,
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  if (!["creating", "mutation_revealed"].includes(bundle.battle.status)) throw new Error("Submission window is closed.");
  if (!bundle.battle.endsAt || Date.now() >= new Date(bundle.battle.endsAt).getTime()) throw new Error("Submission window is closed.");
  const validationError = validateSharedScene(scene, bundle.kit);
  if (validationError) throw new Error(validationError);
  if (!sceneHasContent(scene)) throw new Error("Add something before submitting.");
  const { bytes, contentType } = decodeDataUrl(pngDataUrl);
  const existing = await db().prepare("SELECT id, image_key FROM submissions WHERE battle_id = ?1 AND user_id = ?2").bind(bundle.battle.id, player.userId).first<DbRow>();
  const id = existing ? String(existing.id) : crypto.randomUUID();
  const roundId = bundle.battle.roundId ?? bundle.battle.id;
  const imageKey = `rooms/${bundle.battle.id}/rounds/${roundId}/submissions/${id}.png`;
  await bucket().put(imageKey, bytes, { httpMetadata: { contentType } });
  const draft = await db().prepare(
    "SELECT image_key FROM battle_drafts WHERE battle_id = ?1 AND round_id = ?2 AND user_id = ?3",
  ).bind(bundle.battle.id, roundId, player.userId).first<DbRow>();
  await db().batch([
    db().prepare(
      "INSERT INTO submissions (id, battle_id, user_id, round_id, canvas_scene, image_key, submitted_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(battle_id, user_id) DO UPDATE SET round_id = excluded.round_id, canvas_scene = excluded.canvas_scene, image_key = excluded.image_key, submitted_at = excluded.submitted_at",
    ).bind(id, bundle.battle.id, player.userId, roundId, JSON.stringify(scene), imageKey, new Date().toISOString()),
    db().prepare("DELETE FROM battle_drafts WHERE battle_id = ?1 AND round_id = ?2 AND user_id = ?3").bind(bundle.battle.id, roundId, player.userId),
  ]);
  if (draft?.image_key) await bucket().delete(String(draft.image_key));
}

export async function castSharedBallot(
  idOrCode: string,
  seatToken: string,
  choices: Partial<Record<Medal, string>>,
) {
  const bundle = await loadSharedBundle(idOrCode);
  if (!bundle) throw new Error("Room not found.");
  const player = await authenticateSeat(bundle.battle.id, seatToken);
  if (bundle.battle.status !== "voting") throw new Error("Voting is not open.");
  if (!bundle.submissions.some((submission) => submission.userId === player.userId)) throw new Error("Submit a meme before voting.");
  if (bundle.votes.some((vote) => vote.voterId === player.userId)) throw new Error("Your ballot is already locked.");
  const eligible = bundle.submissions.filter((submission) => submission.userId !== player.userId);
  const requiredMedals = (["gold", "silver", "bronze"] as Medal[]).slice(0, Math.min(3, eligible.length));
  if (!requiredMedals.length) throw new Error("No opponent submission is available.");
  const selected = requiredMedals.map((medal) => choices[medal]).filter(Boolean) as string[];
  if (selected.length !== requiredMedals.length || new Set(selected).size !== selected.length) throw new Error("Place every available medal on a different meme.");
  if (selected.some((id) => !eligible.some((submission) => submission.id === id))) throw new Error("Ballot target is invalid.");
  const now = new Date().toISOString();
  await db().batch(requiredMedals.map((medal) => db().prepare(
    "INSERT INTO votes (id, battle_id, voter_id, round_id, submission_id, medal, points, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
  ).bind(crypto.randomUUID(), bundle.battle.id, player.userId, bundle.battle.roundId ?? bundle.battle.id, choices[medal], medal, medalPoints(medal), now)));
}

export async function submissionImage(submissionId: string, battleId?: string | null, roundId?: string | null) {
  await ensureSharedSchema();
  const row = await db().prepare("SELECT image_key FROM submissions WHERE id = ?1").bind(submissionId).first<DbRow>();
  if (row) return bucket().get(String(row.image_key));
  if (!battleId || !roundId) return null;
  return bucket().get(`rooms/${battleId}/rounds/${roundId}/submissions/${submissionId}.png`);
}
