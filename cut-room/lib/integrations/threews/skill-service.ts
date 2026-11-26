import type { SupabaseClient } from "@supabase/supabase-js";
import { advanceBattleLifecycle, deriveDisplayStatus, transitionBattle } from "@/lib/game/lifecycle";
import { calculateRanking, hasScoredResult, MIN_SCORABLE_SUBMISSIONS, resultPayload } from "@/lib/game/ranking";
import type { Battle, BattleBundle, BattlePlayer, Kit, Medal, Submission, Vote } from "@/lib/game/types";
import { CHAIN_GOBLIN_KIT, DEMO_KIT, LOCAL_DEMO_KITS } from "@/lib/game/demo";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  createSkillSessionToken,
  hashSessionToken,
  verifySkillSessionToken,
  type SkillSessionTokenPayload,
} from "./session-token";
import type { SurgeryThreeWsEventName } from "./events";
import type { ThreeWsEmbedMode, ThreeWsPaymentMode } from "./types";

export class SkillSessionError extends Error {
  constructor(message: string, readonly statusCode = 401) {
    super(message);
  }
}

export type SkillSession = {
  id: string;
  agentId: string;
  hostName: string;
  battleId: string;
  mode: ThreeWsEmbedMode;
  paymentMode: ThreeWsPaymentMode;
  permissions: string[];
  sessionTokenHash: string;
  expiresAt: string;
  createdAt: string;
};

export type BattleEvent = {
  id: string;
  battleId: string;
  eventType: SurgeryThreeWsEventName;
  payload: Record<string, unknown>;
  createdAt: string;
  idempotencyKey?: string | null;
};

export type CreateSkillSessionInput = {
  agentId: string;
  hostName: string;
  themeId?: string;
  battleId?: string;
  mode: ThreeWsEmbedMode;
  paymentMode: ThreeWsPaymentMode;
  maxPlayers?: number;
  durationSeconds?: number;
};

export type EmitBattleEventOptions = {
  idempotencyKey?: string;
};

export type BattleEventCursor = string | { createdAt: string; id: string };

type Row = Record<string, any>;
type SkillStore = {
  sessions: SkillSession[];
  battles: Battle[];
  players: BattlePlayer[];
  submissions: Submission[];
  votes: Vote[];
  events: BattleEvent[];
};
export type SkillPersistence = {
  saveSession(session: SkillSession): Promise<void>;
  findSessionByTokenHash(hash: string): Promise<SkillSession | null>;
  insertEvent(event: BattleEvent): Promise<BattleEvent>;
  getEvents(battleId: string, after?: BattleEventCursor): Promise<BattleEvent[]>;
};

const store = globalThis as typeof globalThis & { __memeSurgerySkillStore?: SkillStore };
let persistenceOverride: SkillPersistence | null = null;

function skillStore() {
  store.__memeSurgerySkillStore ??= {
    sessions: [],
    battles: [],
    players: [],
    submissions: [],
    votes: [],
    events: [],
  };
  return store.__memeSurgerySkillStore;
}

function code() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function kitForTheme(themeId?: string): Kit {
  return (
    LOCAL_DEMO_KITS.find((kit) => kit.id === themeId || kit.slug === themeId || kit.name === themeId) ??
    (themeId === "chain-goblin-starter-pack" ? CHAIN_GOBLIN_KIT : DEMO_KIT)
  );
}

function mapBattle(row: Row): Battle {
  return {
    id: row.id,
    roomCode: row.room_code,
    title: row.title,
    prompt: row.prompt,
    durationSeconds: row.duration_seconds,
    maxPlayers: row.max_players,
    kitId: row.kit_id,
    hostUserId: row.host_user_id,
    isRanked: row.is_ranked ?? false,
    isWager: row.is_wager ?? false,
    status: row.status,
    mutationRule: row.mutation_rule,
    startsAt: row.starts_at ?? null,
    endsAt: row.ends_at ?? null,
    mutationRevealsAt: row.mutation_reveals_at ?? null,
    votingStartsAt: row.voting_starts_at ?? null,
    votingEndsAt: row.voting_ends_at ?? null,
    revealAt: row.reveal_at ?? null,
    finishedAt: row.finished_at ?? null,
    createdAt: row.created_at,
    resultPayload: row.result_payload ?? null,
  };
}

function battleToRow(battle: Battle) {
  return {
    room_code: battle.roomCode,
    title: battle.title,
    prompt: battle.prompt,
    duration_seconds: battle.durationSeconds,
    max_players: battle.maxPlayers,
    kit_id: battle.kitId,
    host_user_id: battle.hostUserId,
    is_ranked: battle.isRanked,
    is_wager: battle.isWager,
    status: battle.status,
    mutation_rule: battle.mutationRule,
    starts_at: battle.startsAt,
    ends_at: battle.endsAt,
    mutation_reveals_at: battle.mutationRevealsAt,
    voting_starts_at: battle.votingStartsAt,
    voting_ends_at: battle.votingEndsAt,
    reveal_at: battle.revealAt,
    finished_at: battle.finishedAt,
    result_payload: battle.resultPayload,
  };
}

function mapPlayer(row: Row): BattlePlayer {
  return {
    id: row.id,
    battleId: row.battle_id,
    userId: row.user_id,
    displayName: row.users?.display_name ?? row.display_name ?? "Unknown Operator",
    joinedAt: row.joined_at,
  };
}

function mapSubmission(row: Row): Submission {
  return {
    id: row.id,
    battleId: row.battle_id,
    userId: row.user_id,
    canvasScene: row.canvas_scene,
    imageUrl: row.image_url,
    submittedAt: row.submitted_at,
  };
}

function mapVote(row: Row): Vote {
  return {
    id: row.id,
    battleId: row.battle_id,
    voterId: row.voter_id,
    submissionId: row.submission_id,
    medal: row.medal,
    points: row.points,
    createdAt: row.created_at,
  };
}

function mapSession(row: Row): SkillSession {
  return {
    id: row.id,
    agentId: row.agent_id,
    hostName: row.host_name,
    battleId: row.battle_id,
    mode: row.mode,
    paymentMode: row.payment_mode,
    permissions: Array.isArray(row.permissions) ? row.permissions : [],
    sessionTokenHash: row.session_token_hash,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}

function sessionToRow(session: SkillSession) {
  return {
    id: session.id,
    agent_id: session.agentId,
    host_name: session.hostName,
    battle_id: session.battleId,
    mode: session.mode,
    payment_mode: session.paymentMode,
    permissions: session.permissions,
    session_token_hash: session.sessionTokenHash,
    expires_at: session.expiresAt,
    created_at: session.createdAt,
  };
}

function mapEvent(row: Row): BattleEvent {
  return {
    id: row.id,
    battleId: row.battle_id,
    eventType: row.event_type,
    payload: row.payload ?? {},
    createdAt: row.created_at,
    idempotencyKey: row.idempotency_key ?? null,
  };
}

function eventToRow(event: BattleEvent) {
  return {
    id: event.id,
    battle_id: event.battleId,
    event_type: event.eventType,
    payload: event.payload,
    idempotency_key: event.idempotencyKey ?? null,
    created_at: event.createdAt,
  };
}

async function fetchSupabaseKit(supabase: SupabaseClient, kitId: string): Promise<Kit> {
  const localKit = LOCAL_DEMO_KITS.find((kit) => kit.id === kitId);
  const { data: kit, error: kitError } = await supabase.from("kits").select("*").eq("id", kitId).maybeSingle();
  if (kitError || !kit) {
    if (localKit) return localKit;
    throw new Error(kitError?.message ?? "Kit was not found.");
  }
  const { data: assets, error: assetsError } = await supabase
    .from("kit_assets")
    .select("*")
    .eq("kit_id", kitId)
    .order("sort_order");
  if (assetsError) throw new Error(assetsError.message);
  return {
    id: kit.id,
    slug: kit.slug,
    name: kit.name,
    description: kit.description,
    visualStyle: kit.visual_style ?? null,
    licenseType: kit.license_type ?? null,
    publicationStatus: kit.publication_status ?? null,
    prompts: kit.prompt_bank?.length ? kit.prompt_bank : localKit?.prompts ?? [],
    mutationRules: kit.mutation_rules?.length ? kit.mutation_rules : localKit?.mutationRules ?? [],
    assets: (assets ?? []).map((asset) => ({
      id: asset.id,
      kitId: asset.kit_id,
      name: asset.name,
      assetUrl: asset.asset_url,
      kind: asset.kind,
      category: asset.category ?? "ui-elements",
      sortOrder: asset.sort_order,
      licenseStatus: asset.license_status ?? "original",
      safetyStatus: asset.safety_status ?? "production_safe",
      sourceUrl: asset.source_url ?? null,
      attributionText: asset.attribution_text ?? null,
      notes: asset.notes ?? null,
      allowInRanked: asset.allow_in_ranked ?? true,
      allowInWager: asset.allow_in_wager ?? true,
      allowInPublicArchive: asset.allow_in_public_archive ?? true,
      tags: asset.tags ?? [],
    })),
  };
}

function memoryPersistence(): SkillPersistence {
  return {
    async saveSession(session) {
      const db = skillStore();
      db.sessions = db.sessions.filter((candidate) => candidate.id !== session.id);
      db.sessions.push(session);
    },
    async findSessionByTokenHash(tokenHash) {
      return skillStore().sessions.find((session) => session.sessionTokenHash === tokenHash) ?? null;
    },
    async insertEvent(event) {
      const db = skillStore();
      if (event.idempotencyKey) {
        const existing = db.events.find(
          (candidate) =>
            candidate.battleId === event.battleId &&
            candidate.eventType === event.eventType &&
            candidate.idempotencyKey === event.idempotencyKey,
        );
        if (existing) return existing;
      }
      db.events.push(event);
      db.events.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return event;
    },
    async getEvents(battleId, after) {
      const since = typeof after === "string" ? after : after?.createdAt;
      const sinceId = typeof after === "string" ? "" : after?.id ?? "";
      const sinceTime = since ? new Date(since).getTime() : 0;
      return skillStore().events.filter(
        (event) =>
          event.battleId === battleId &&
          (new Date(event.createdAt).getTime() > sinceTime ||
            (event.createdAt === since && event.id > sinceId)),
      );
    },
  };
}

function supabasePersistence(supabase: SupabaseClient): SkillPersistence {
  return {
    async saveSession(session) {
      const { error } = await supabase.from("skill_sessions").insert(sessionToRow(session));
      if (error) throw new Error(error.message);
    },
    async findSessionByTokenHash(tokenHash) {
      const { data, error } = await supabase
        .from("skill_sessions")
        .select("*")
        .eq("session_token_hash", tokenHash)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapSession(data) : null;
    },
    async insertEvent(event) {
      const { data, error } = await supabase.from("battle_events").insert(eventToRow(event)).select("*").single();
      if (!error && data) return mapEvent(data);
      if (error?.code === "23505" && event.idempotencyKey) {
        const existing = await supabase
          .from("battle_events")
          .select("*")
          .eq("battle_id", event.battleId)
          .eq("event_type", event.eventType)
          .eq("idempotency_key", event.idempotencyKey)
          .maybeSingle();
        if (existing.error) throw new Error(existing.error.message);
        if (existing.data) return mapEvent(existing.data);
      }
      throw new Error(error?.message ?? "Could not insert battle event.");
    },
    async getEvents(battleId, after) {
      const since = typeof after === "string" ? after : after?.createdAt;
      const sinceId = typeof after === "string" ? "" : after?.id ?? "";
      let query = supabase
        .from("battle_events")
        .select("*")
        .eq("battle_id", battleId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      if (since) query = query.gte("created_at", since);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? [])
        .map(mapEvent)
        .filter((event) => !since || event.createdAt > since || (event.createdAt === since && event.id > sinceId));
    },
  };
}

function persistence() {
  if (persistenceOverride) return persistenceOverride;
  const supabase = getSupabaseAdminClient();
  return supabase ? supabasePersistence(supabase) : memoryPersistence();
}

function localBundleForBattle(battle: Battle): BattleBundle {
  const db = skillStore();
  return {
    battle,
    kit: kitForTheme(battle.kitId),
    players: db.players.filter((player) => player.battleId === battle.id),
    submissions: db.submissions.filter((submission) => submission.battleId === battle.id),
    votes: db.votes.filter((vote) => vote.battleId === battle.id),
  };
}

async function supabaseBundleForBattle(supabase: SupabaseClient, battle: Battle): Promise<BattleBundle> {
  const [players, submissions, votes, kit] = await Promise.all([
    supabase.from("battle_players").select("*, users(display_name)").eq("battle_id", battle.id),
    supabase.from("submissions").select("*").eq("battle_id", battle.id),
    supabase.from("votes").select("*").eq("battle_id", battle.id),
    fetchSupabaseKit(supabase, battle.kitId),
  ]);
  if (players.error) throw new Error(players.error.message);
  if (submissions.error) throw new Error(submissions.error.message);
  if (votes.error) throw new Error(votes.error.message);
  return {
    battle,
    kit,
    players: (players.data ?? []).map(mapPlayer),
    submissions: (submissions.data ?? []).map(mapSubmission),
    votes: (votes.data ?? []).map(mapVote),
  };
}

function hostUserId(agentId: string) {
  return `skill-host:${agentId}`;
}

function eventPayload(bundle: BattleBundle, extra: Record<string, unknown> = {}) {
  return {
    battleId: bundle.battle.id,
    roomCode: bundle.battle.roomCode,
    status: bundle.battle.status,
    phase: deriveDisplayStatus(bundle.battle),
    kitName: bundle.kit.name,
    prompt: bundle.battle.prompt,
    playerCount: bundle.players.length,
    submissionsCount: bundle.submissions.length,
    votesCount: bundle.votes.length,
    ...extra,
  };
}

export async function emitBattleEvent(
  battleId: string,
  eventType: SurgeryThreeWsEventName,
  payload: Record<string, unknown>,
  options: EmitBattleEventOptions = {},
) {
  const event: BattleEvent = {
    id: crypto.randomUUID(),
    battleId,
    eventType,
    payload,
    idempotencyKey: options.idempotencyKey ?? null,
    createdAt: new Date().toISOString(),
  };
  return persistence().insertEvent(event);
}

export async function getBattleEvents(battleId: string, after?: BattleEventCursor) {
  return persistence().getEvents(battleId, after);
}

async function saveBattle(battle: Battle) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    const db = skillStore();
    const index = db.battles.findIndex((candidate) => candidate.id === battle.id);
    if (index >= 0) db.battles[index] = battle;
    else db.battles.unshift(battle);
    return;
  }
  const { error } = await supabase.from("battles").update(battleToRow(battle)).eq("id", battle.id);
  if (error) throw new Error(error.message);
}

function eventForTransition(status: Battle["status"]): SurgeryThreeWsEventName | null {
  if (status === "mutation_revealed") return "surgery.mutation_revealed";
  if (status === "voting") return "surgery.voting_started";
  if (status === "reveal") return "surgery.results_revealed";
  if (status === "finished") return "surgery.winner_declared";
  return null;
}

async function synchronizeBattle(battle: Battle) {
  const bundle = await bundleForBattle(battle);
  const voters = new Set(bundle.votes.map((vote) => vote.voterId));
  const next = advanceBattleLifecycle(battle, {
    entriesProcessed: true,
    allEligibleVotesIn:
      bundle.submissions.length < MIN_SCORABLE_SUBMISSIONS ||
      (bundle.submissions.length > 0 && voters.size >= bundle.submissions.length),
  });
  if (next === battle || next.status === battle.status) return battle;
  const finalBattle = next.status === "finished" && !next.resultPayload
    ? { ...next, resultPayload: resultPayload({ ...bundle, battle: next }) }
    : next;
  await saveBattle(finalBattle);
  const event = eventForTransition(finalBattle.status);
  if (event) {
    await emitBattleEvent(
      finalBattle.id,
      event,
      eventPayload({ ...bundle, battle: finalBattle }, { mutationRule: finalBattle.mutationRule }),
      { idempotencyKey: finalBattle.status },
    );
  }
  return finalBattle;
}

async function bundleForBattle(battle: Battle) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return localBundleForBattle(battle);
  return supabaseBundleForBattle(supabase, battle);
}

export async function loadSkillBundle(battleId: string) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    const battle = skillStore().battles.find(
      (candidate) => candidate.id === battleId || candidate.roomCode === battleId.toUpperCase(),
    );
    if (!battle) return null;
    return localBundleForBattle(await synchronizeBattle(battle));
  }

  const query = supabase.from("battles").select("*");
  const { data, error } = isUuid(battleId)
    ? await query.eq("id", battleId).maybeSingle()
    : await query.eq("room_code", battleId.toUpperCase()).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const battle = await synchronizeBattle(mapBattle(data));
  return bundleForBattle(battle);
}

async function createHostedBundle(input: CreateSkillSessionInput, kit: Kit, now: string) {
  const supabase = getSupabaseAdminClient();
  const battle: Battle = {
    id: crypto.randomUUID(),
    roomCode: code(),
    title: `${input.hostName} Hosted Surgery`,
    prompt: pick(kit.prompts) ?? "Make the patient visibly worse.",
    durationSeconds: input.durationSeconds ?? (input.mode === "demo" ? 120 : 180),
    maxPlayers: Math.min(12, Math.max(4, input.maxPlayers ?? 4)),
    kitId: kit.id,
    hostUserId: hostUserId(input.agentId),
    isRanked: input.mode === "ranked",
    isWager: false,
    status: "waiting",
    mutationRule: pick(kit.mutationRules) ?? "Mutation incoming.",
    startsAt: null,
    endsAt: null,
    mutationRevealsAt: null,
    votingStartsAt: null,
    votingEndsAt: null,
    revealAt: null,
    finishedAt: null,
    createdAt: now,
    resultPayload: null,
  };

  if (!supabase) {
    const db = skillStore();
    db.battles.unshift(battle);
    db.players.push({
      id: crypto.randomUUID(),
      battleId: battle.id,
      userId: battle.hostUserId,
      displayName: input.hostName,
      joinedAt: now,
    });
    return localBundleForBattle(battle);
  }

  const authUser = await supabase.auth.admin.createUser({
    email: `skill-${battle.id}@meme-surgery.example`,
    email_confirm: true,
    user_metadata: {
      display_name: input.hostName,
      threews_agent_id: input.agentId,
    },
  });
  if (authUser.error || !authUser.data.user) {
    throw new Error(authUser.error?.message ?? "Could not create skill host user.");
  }
  const userId = authUser.data.user.id;
  const displayName = input.hostName.slice(0, 40);
  const profile = await supabase
    .from("users")
    .upsert({ id: userId, display_name: displayName }, { onConflict: "id" });
  if (profile.error) throw new Error(profile.error.message);

  const { data, error } = await supabase
    .from("battles")
    .insert({
      id: battle.id,
      ...battleToRow({ ...battle, hostUserId: userId }),
      created_at: now,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Battle creation failed.");
  const joined = await supabase.from("battle_players").insert({ battle_id: data.id, user_id: userId });
  if (joined.error) throw new Error(joined.error.message);
  return supabaseBundleForBattle(supabase, mapBattle(data));
}

export async function createSkillSession(input: CreateSkillSessionInput, origin: string) {
  const kit = kitForTheme(input.themeId);
  let bundle = input.battleId ? await loadSkillBundle(input.battleId) : null;
  const now = new Date().toISOString();

  if (input.battleId && !bundle) {
    throw new Error("Existing battle not found for battleId.");
  }

  if (!bundle) {
    bundle = await createHostedBundle(input, kit, now);
    await emitBattleEvent(
      bundle.battle.id,
      "surgery.room_created",
      eventPayload(bundle, { title: bundle.battle.title, maxPlayers: bundle.battle.maxPlayers }),
      { idempotencyKey: "room_created" },
    );
    await emitBattleEvent(
      bundle.battle.id,
      "surgery.player_joined",
      eventPayload(bundle, {
        playerAlias: input.hostName,
        playerCount: bundle.players.length,
        maxPlayers: bundle.battle.maxPlayers,
      }),
      { idempotencyKey: `player_joined:${bundle.battle.hostUserId}` },
    );
  }

  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 6).toISOString();
  const permissions = ["host", "embed", "narrate", "events", "results"];
  const payload: SkillSessionTokenPayload = {
    sessionId,
    battleId: bundle.battle.id,
    agentId: input.agentId,
    permissions,
    expiresAt,
  };
  const sessionToken = createSkillSessionToken(payload);
  const session: SkillSession = {
    id: sessionId,
    agentId: input.agentId,
    hostName: input.hostName,
    battleId: bundle.battle.id,
    mode: input.mode,
    paymentMode: input.paymentMode,
    permissions,
    sessionTokenHash: hashSessionToken(sessionToken),
    expiresAt,
    createdAt: now,
  };
  await persistence().saveSession(session);

  return {
    sessionId,
    battleId: bundle.battle.id,
    sessionToken,
    embedUrl: `${origin}/surgery/embed?sessionToken=${encodeURIComponent(sessionToken)}`,
    status: bundle.battle.status,
    themeTitle: bundle.kit.name,
    prompt: bundle.battle.prompt,
  };
}

export async function validateSkillSession(sessionToken: string) {
  let payload: SkillSessionTokenPayload;
  try {
    payload = verifySkillSessionToken(sessionToken);
  } catch (cause) {
    throw new SkillSessionError(cause instanceof Error ? cause.message : "Invalid skill session token.", 401);
  }
  const session = await persistence().findSessionByTokenHash(hashSessionToken(sessionToken));
  if (!session) throw new SkillSessionError("Skill session not found.", 401);
  if (session.id !== payload.sessionId || session.battleId !== payload.battleId) {
    throw new SkillSessionError("Skill session token does not match stored session.", 401);
  }
  if (new Date(session.expiresAt).getTime() <= Date.now()) throw new SkillSessionError("Skill session expired.", 401);
  return { session, payload };
}

export async function startSkillBattle(battleId: string, sessionToken: string) {
  const { session } = await validateSkillSession(sessionToken);
  if (!session.permissions.includes("host")) throw new SkillSessionError("Session cannot host battles.", 403);
  if (session.battleId !== battleId) throw new SkillSessionError("Session does not control this battle.", 403);
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  const transition = transitionBattle(bundle.battle, "countdown", { actor: "host" });
  if (!transition.ok) throw new Error(transition.reason);
  await saveBattle(transition.battle);
  const nextBundle = await bundleForBattle(transition.battle);
  await emitBattleEvent(
    battleId,
    "surgery.battle_started",
    eventPayload(nextBundle, {
      durationSeconds: transition.battle.durationSeconds,
      mutationRevealsAt: transition.battle.mutationRevealsAt,
    }),
    { idempotencyKey: "battle_started" },
  );
  return nextBundle;
}

export async function statusForBattle(battleId: string) {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  const phase = deriveDisplayStatus(bundle.battle);
  return {
    battleId: bundle.battle.id,
    roomCode: bundle.battle.roomCode,
    status: bundle.battle.status,
    phase,
    players: bundle.players.map((player) => ({ id: player.id, displayName: player.displayName })),
    maxPlayers: bundle.battle.maxPlayers,
    theme: { id: bundle.kit.id, title: bundle.kit.name, slug: bundle.kit.slug },
    prompt: bundle.battle.prompt,
    startsAt: bundle.battle.startsAt,
    endsAt: bundle.battle.endsAt,
    mutationRule: phase === "mutation_revealed" || phase === "voting" || phase === "reveal" || phase === "finished"
      ? bundle.battle.mutationRule
      : null,
    submissionsCount: bundle.submissions.length,
    votesCount: bundle.votes.length,
    paymentReady: false,
  };
}

export async function resultsForBattle(battleId: string, origin = "") {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  if (deriveDisplayStatus(bundle.battle) !== "finished") return null;
  const ranking = calculateRanking(bundle);
  const winner = hasScoredResult(bundle) ? ranking[0] : undefined;
  return {
    battleId: bundle.battle.id,
    winner: winner
      ? {
          player: winner.player?.displayName ?? "Anonymous Surgeon",
          points: winner.points,
          medals: winner.medals,
        }
      : null,
    rankings: ranking.map((entry, index) => ({
      position: index + 1,
      player: entry.player?.displayName ?? "Anonymous Surgeon",
      points: entry.points,
      medals: entry.medals,
      submissionId: entry.submission.id,
    })),
    submissions: ranking.map((entry) => ({
      id: entry.submission.id,
      imageUrl: entry.submission.imageUrl,
      submittedAt: entry.submission.submittedAt,
    })),
    medalBreakdown: ranking.map((entry) => ({
      submissionId: entry.submission.id,
      medals: entry.medals,
    })),
    archiveUrl: `${origin}/battle/${bundle.battle.roomCode}/results`,
  };
}

export function setSkillPersistenceForTests(next: SkillPersistence | null) {
  persistenceOverride = next;
}

export function resetSkillStoreForTests() {
  store.__memeSurgerySkillStore = undefined;
  persistenceOverride = null;
}

const TEST_HOST_PREFIX = "TEST_HOST_";
const smokeMedals: Medal[] = ["gold", "silver", "bronze"];

function assertTestHostBattle(battle: Battle) {
  if (!battle.title.startsWith(TEST_HOST_PREFIX)) {
    throw new Error("Dev helper refused to modify a battle that was not created by Local Test Host.");
  }
}

function fakeAlias(index: number) {
  const aliases = ["Surgeon", "GlitchDentist", "CursorPriest", "PacketNurse", "ChartExorcist", "NullIntern"];
  return `${TEST_HOST_PREFIX}${aliases[index % aliases.length]}_${String(index + 1).padStart(2, "0")}`;
}

function dummyScene(label: string) {
  return {
    version: 1 as const,
    width: 1080,
    height: 1080,
    background: "#100b0e",
    nodes: [
      {
        id: crypto.randomUUID(),
        type: "text" as const,
        text: label,
        x: 540,
        y: 540,
        fill: "#f4ecdf",
        fontSize: 42,
        strokeEnabled: true,
        rotation: 0,
        opacity: 1,
        scaleX: 1,
        scaleY: 1,
        inverted: false,
        grayscale: false,
      },
    ],
  };
}

function dummyImage(label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#100b0e"/><path d="M90 90h900v900H90z" fill="none" stroke="#e6384f" stroke-width="18"/><text x="540" y="500" fill="#f4ecdf" font-family="Courier New, monospace" font-size="54" font-weight="700" text-anchor="middle">${label}</text><text x="540" y="580" fill="#e6384f" font-family="Courier New, monospace" font-size="30" text-anchor="middle">LOCAL TEST SPECIMEN</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function devAddFakePlayers(battleId: string, count = 1) {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  assertTestHostBattle(bundle.battle);
  const available = Math.max(0, bundle.battle.maxPlayers - bundle.players.length);
  const addCount = Math.min(Math.max(0, count), available);
  const supabase = getSupabaseAdminClient();
  const created: BattlePlayer[] = [];

  if (!supabase) {
    const db = skillStore();
    for (let index = 0; index < addCount; index += 1) {
      const player: BattlePlayer = {
        id: crypto.randomUUID(),
        battleId: bundle.battle.id,
        userId: `test-host-player:${crypto.randomUUID()}`,
        displayName: fakeAlias(bundle.players.length + index),
        joinedAt: new Date().toISOString(),
      };
      db.players.push(player);
      created.push(player);
      await emitBattleEvent(
        bundle.battle.id,
        "surgery.player_joined",
        eventPayload({ ...bundle, players: [...bundle.players, ...created] }, {
          playerAlias: player.displayName,
          playerCount: bundle.players.length + created.length,
          maxPlayers: bundle.battle.maxPlayers,
        }),
        { idempotencyKey: `player_joined:${player.userId}` },
      );
    }
    return { added: created.length, players: [...bundle.players, ...created] };
  }

  for (let index = 0; index < addCount; index += 1) {
    const alias = fakeAlias(bundle.players.length + index);
    const auth = await supabase.auth.admin.createUser({
      email: `test-host-${bundle.battle.id}-${Date.now()}-${index}@meme-surgery.example`,
      email_confirm: true,
      user_metadata: { display_name: alias, local_test_host: true },
    });
    if (auth.error || !auth.data.user) throw new Error(auth.error?.message ?? "Could not create fake player.");
    const userId = auth.data.user.id;
    const profile = await supabase.from("users").upsert({ id: userId, display_name: alias }, { onConflict: "id" });
    if (profile.error) throw new Error(profile.error.message);
    const joined = await supabase
      .from("battle_players")
      .insert({ battle_id: bundle.battle.id, user_id: userId })
      .select("*")
      .single();
    if (joined.error || !joined.data) throw new Error(joined.error?.message ?? "Could not add fake player.");
    const player = mapPlayer({ ...joined.data, display_name: alias });
    created.push(player);
    await emitBattleEvent(
      bundle.battle.id,
      "surgery.player_joined",
      eventPayload({ ...bundle, players: [...bundle.players, ...created] }, {
        playerAlias: alias,
        playerCount: bundle.players.length + created.length,
        maxPlayers: bundle.battle.maxPlayers,
      }),
      { idempotencyKey: `player_joined:${userId}` },
    );
  }
  return { added: created.length, players: [...bundle.players, ...created] };
}

export async function devSubmitDummyEntries(battleId: string) {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  assertTestHostBattle(bundle.battle);
  const submittedUserIds = new Set(bundle.submissions.map((submission) => submission.userId));
  const targets = bundle.players.filter((player) => !submittedUserIds.has(player.userId));
  const supabase = getSupabaseAdminClient();
  const created: Submission[] = [];

  if (!supabase) {
    const db = skillStore();
    for (const player of targets) {
      const submission: Submission = {
        id: crypto.randomUUID(),
        battleId: bundle.battle.id,
        userId: player.userId,
        canvasScene: dummyScene(player.displayName),
        imageUrl: dummyImage(player.displayName),
        submittedAt: new Date().toISOString(),
      };
      db.submissions.push(submission);
      created.push(submission);
      await emitBattleEvent(bundle.battle.id, "surgery.submission_received", eventPayload(bundle, {
        playerAlias: player.displayName,
        submissionCount: bundle.submissions.length + created.length,
        expectedSubmissions: bundle.players.length,
      }), { idempotencyKey: `submission:${player.userId}` });
    }
    return { submitted: created.length };
  }

  for (const player of targets) {
    const submission = await supabase
      .from("submissions")
      .upsert({
        battle_id: bundle.battle.id,
        user_id: player.userId,
        canvas_scene: dummyScene(player.displayName),
        image_url: dummyImage(player.displayName),
        chain_payload: { localTestHost: true },
        submitted_at: new Date().toISOString(),
      }, { onConflict: "battle_id,user_id" })
      .select("*")
      .single();
    if (submission.error || !submission.data) throw new Error(submission.error?.message ?? "Could not submit dummy entry.");
    created.push(mapSubmission(submission.data));
    await emitBattleEvent(bundle.battle.id, "surgery.submission_received", eventPayload(bundle, {
      playerAlias: player.displayName,
      submissionCount: bundle.submissions.length + created.length,
      expectedSubmissions: bundle.players.length,
    }), { idempotencyKey: `submission:${player.userId}` });
  }
  return { submitted: created.length };
}

export async function devSubmitRandomVotes(battleId: string) {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  assertTestHostBattle(bundle.battle);
  if (bundle.submissions.length < 4) throw new Error("At least four submissions are required for dummy voting.");
  const existingVoters = new Set(bundle.votes.map((vote) => vote.voterId));
  const supabase = getSupabaseAdminClient();
  let voteCount = 0;

  for (const own of bundle.submissions) {
    if (existingVoters.has(own.userId)) continue;
    const targets = bundle.submissions.filter((submission) => submission.userId !== own.userId).slice(0, 3);
    if (targets.length < 3) continue;
    if (!supabase) {
      const db = skillStore();
      smokeMedals.forEach((medal, index) => {
        db.votes.push({
          id: crypto.randomUUID(),
          battleId: bundle.battle.id,
          voterId: own.userId,
          submissionId: targets[index].id,
          medal,
          points: medal === "gold" ? 3 : medal === "silver" ? 2 : 1,
          createdAt: new Date().toISOString(),
        });
        voteCount += 1;
      });
    } else {
      const inserted = await supabase.from("votes").insert(smokeMedals.map((medal, index) => ({
        battle_id: bundle.battle.id,
        voter_id: own.userId,
        submission_id: targets[index].id,
        medal,
      })));
      if (inserted.error) throw new Error(inserted.error.message);
      voteCount += smokeMedals.length;
    }
    await emitBattleEvent(bundle.battle.id, "surgery.vote_received", eventPayload(bundle, {
      votesReceived: bundle.votes.length + voteCount,
      eligibleVoters: bundle.submissions.length,
    }), { idempotencyKey: `vote:${own.userId}` });
  }
  return { votes: voteCount };
}

export async function devForceAdvanceBattle(battleId: string) {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) throw new Error("Battle not found.");
  assertTestHostBattle(bundle.battle);
  const battle = bundle.battle;
  const target = battle.status === "waiting"
    ? "countdown"
    : battle.status === "countdown"
      ? "creating"
      : battle.status === "creating"
        ? "mutation_revealed"
        : battle.status === "mutation_revealed"
          ? "submitting_locked"
          : battle.status === "submitting_locked"
            ? "voting"
            : battle.status === "voting"
              ? "reveal"
              : battle.status === "reveal"
                ? "finished"
                : null;
  if (!target) return { status: battle.status };
  const now = target === "finished" && battle.revealAt
    ? new Date(new Date(battle.revealAt).getTime() + 5_000)
    : new Date(Date.now() + 3_600_000);
  const transition = transitionBattle(battle, target, {
    actor: target === "countdown" ? "host" : "system",
    now,
    entriesProcessed: true,
    allEligibleVotesIn: true,
  });
  if (!transition.ok) throw new Error(transition.reason);
  const next = transition.battle.status === "finished" && !transition.battle.resultPayload
    ? { ...transition.battle, resultPayload: resultPayload({ ...bundle, battle: transition.battle }) }
    : transition.battle;
  await saveBattle(next);
  const event = target === "countdown" ? "surgery.battle_started" : eventForTransition(next.status);
  if (event) {
    await emitBattleEvent(next.id, event, eventPayload({ ...bundle, battle: next }, {
      mutationRule: next.mutationRule,
      durationSeconds: next.durationSeconds,
    }), { idempotencyKey: next.status });
  }
  return { status: next.status, phase: deriveDisplayStatus(next) };
}

export async function devResetTestBattle(battleId: string) {
  const bundle = await loadSkillBundle(battleId);
  if (!bundle) return { deleted: false };
  assertTestHostBattle(bundle.battle);
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    const db = skillStore();
    db.battles = db.battles.filter((battle) => battle.id !== bundle.battle.id);
    db.players = db.players.filter((player) => player.battleId !== bundle.battle.id);
    db.submissions = db.submissions.filter((submission) => submission.battleId !== bundle.battle.id);
    db.votes = db.votes.filter((vote) => vote.battleId !== bundle.battle.id);
    db.events = db.events.filter((event) => event.battleId !== bundle.battle.id);
    db.sessions = db.sessions.filter((session) => session.battleId !== bundle.battle.id);
    return { deleted: true };
  }
  const deleted = await supabase.from("battles").delete().eq("id", bundle.battle.id);
  if (deleted.error) throw new Error(deleted.error.message);
  return { deleted: true };
}
