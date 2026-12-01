"use client";

import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { DEMO_KIT, LOCAL_DEMO_KITS } from "./demo";
import { assetIsAllowedInRoom, validateKitForRoom } from "./asset-safety";
import { getBattlePackKit, getPublishedThemeKits, getThemeManifest, persistBattlePack, themeManifestToKit } from "./material-bank";
import { generateBattlePack } from "./battle-pack-generator";
import { suggestBattlePack } from "@/lib/intelligence/suggest-pack";
import {
  computeSubmissionMetrics,
  finalizeBattleIntelligence,
  finalizeBattleIntelligenceFromBundle,
  recordSubmissionAssetUsage,
  type SubmissionCaptureContextInput,
} from "./intelligence";
import {
  advanceBattleLifecycle,
  canSubmitEntry,
  canSubmitVote,
  transitionBattle,
  validateBallot,
  validateBattleJoin,
} from "./lifecycle";
import { medalPoints, MIN_SCORABLE_SUBMISSIONS, resultPayload } from "./ranking";
import { getRoomSeat, saveRoomSeat } from "./guest";
import type {
  Battle,
  BattleBundle,
  BattlePlayer,
  CanvasScene,
  CreateBattleInput,
  GuestUser,
  Kit,
  Medal,
  Submission,
  Vote,
} from "./types";

const LOCAL_DB_KEY = "meme-surgery:local-db";
const LOCAL_EVENT = "meme-surgery:update";
const STORAGE_BUCKET = "submissions";
let memoryLocalDb: LocalDb | null = null;
let localMemoryWarningShown = false;

async function sharedRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new Error(payload.error ?? "Shared room request failed.");
  return payload;
}

function seatHeaders(idOrCode: string) {
  const seatToken = getRoomSeat(idOrCode);
  if (!seatToken) throw new Error("This device no longer has the room seat. Rejoin before the round starts.");
  return { Authorization: `Bearer ${seatToken}` };
}

type RoomSeatResponse = { battle: Battle; seatToken: string };

function logIntelligenceFailure(label: string, cause: unknown) {
  console.warn(`[Meme Intelligence] ${label}`, cause);
}

export async function runIntelligenceSafely<T>(label: string, work: () => Promise<T>) {
  try {
    return await work();
  } catch (cause) {
    logIntelligenceFailure(label, cause);
    return null;
  }
}

type LocalDb = {
  kits: Kit[];
  battles: Battle[];
  players: BattlePlayer[];
  submissions: Submission[];
  votes: Vote[];
};

export type SoloBattleInput = {
  kitId: string;
  prompt: string;
  durationSeconds: number | null;
  fakeOpponents: number;
  packMode: "all" | "random_seeded" | "suggested";
};

type Row = Record<string, any>;
type LegacyBattle = Battle & { startedAt?: string | null; votingStartedAt?: string | null };

function emptyLocalDb(): LocalDb {
  return { kits: LOCAL_DEMO_KITS, battles: [], players: [], submissions: [], votes: [] };
}

function migrateLocalBattle(battle: LegacyBattle): Battle {
  const startsAt = battle.startsAt ?? battle.startedAt ?? null;
  const startsTime = startsAt ? new Date(startsAt).getTime() : null;
  const votingStartsAt = battle.votingStartsAt ?? battle.votingStartedAt ?? null;
  return {
    ...battle,
    isRanked: battle.isRanked ?? false,
    isWager: battle.isWager ?? false,
    startsAt,
    endsAt:
      battle.endsAt ??
      (startsTime === null ? null : new Date(startsTime + battle.durationSeconds * 1000).toISOString()),
    mutationRevealsAt:
      battle.mutationRevealsAt ??
      (startsTime === null
        ? null
        : new Date(startsTime + Math.ceil(battle.durationSeconds / 2) * 1000).toISOString()),
    votingStartsAt,
    votingEndsAt:
      battle.votingEndsAt ??
      (votingStartsAt ? new Date(new Date(votingStartsAt).getTime() + 90_000).toISOString() : null),
    revealAt: battle.revealAt ?? null,
  };
}

function readLocalDb(): LocalDb {
  if (memoryLocalDb) return memoryLocalDb;
  const value = window.localStorage.getItem(LOCAL_DB_KEY);
  if (!value) return emptyLocalDb();
  try {
    const db = JSON.parse(value) as LocalDb;
    const demoIds = new Set(LOCAL_DEMO_KITS.map((kit) => kit.id));
    db.kits = [...LOCAL_DEMO_KITS, ...db.kits.filter((kit) => !demoIds.has(kit.id))];
    db.battles = db.battles.map((battle) => migrateLocalBattle(battle as LegacyBattle));
    return db;
  } catch {
    return emptyLocalDb();
  }
}

function writeLocalDb(db: LocalDb) {
  memoryLocalDb = db;
  try {
    const lightweight: LocalDb = {
      ...db,
      submissions: db.submissions.map((submission) => ({
        ...submission,
        imageUrl: submission.imageUrl.startsWith("data:image/") ? "" : submission.imageUrl,
      })),
    };
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(lightweight));
  } catch (cause) {
    if (!localMemoryWarningShown) {
      console.warn("[Meme Surgery] localStorage quota exceeded. Continuing in memory for this dev session.", cause);
      localMemoryWarningShown = true;
    }
  }
  window.dispatchEvent(new Event(LOCAL_EVENT));
}

function code() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
}

function isUuidLike(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}

function captureContextForSubmission(
  battle: Battle,
  userId: string | null,
  kit: Kit | undefined,
  submittedAt: string,
): SubmissionCaptureContextInput {
  return {
    battleId: battle.id,
    userId,
    themeId: battle.themeId ?? kit?.themeId ?? battle.kitId,
    battlePackId: battle.battlePackId ?? kit?.battlePackId ?? null,
    prompt: battle.prompt,
    mutationRule: battle.mutationRule,
    endsAt: battle.endsAt,
    submittedAt,
    sectionByAsset: new Map((kit?.assets ?? []).map((asset) => [
      asset.id,
      asset.sectionName ?? asset.sectionSlug ?? asset.category,
    ])),
  };
}

function debugBattleCreate(battle: Battle, kitId: string) {
  if (process.env.NODE_ENV === "production") return;
  console.info("[Meme Surgery] created battle", {
    id: battle.id,
    selectedThemeId: kitId,
    redirectUrl: `/battle/${battle.id}`,
    storageMode: isSupabaseConfigured() ? "supabase" : "memory",
  });
}

function mutationRule(kit: Kit) {
  const rules = kit.mutationRules.length ? kit.mutationRules : DEMO_KIT.mutationRules;
  return rules[Math.floor(Math.random() * rules.length)];
}

function fakeAlias(index: number) {
  const aliases = ["SyntheticSurgeon", "FakeDentist", "BotIntern", "DummyPriest", "MockMedic"];
  return `${aliases[index % aliases.length]}_${String(index + 1).padStart(2, "0")}`;
}

function fakeUserId() {
  return `fake:${crypto.randomUUID()}`;
}

function placeholderImage(label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#100b0e"/><path d="M90 90h900v900H90z" fill="none" stroke="#e6384f" stroke-width="18"/><text x="540" y="500" fill="#f4ecdf" font-family="Courier New, monospace" font-size="58" font-weight="700" text-anchor="middle">${label}</text><text x="540" y="585" fill="#e6384f" font-family="Courier New, monospace" font-size="30" text-anchor="middle">SOLO TEST SPECIMEN</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function sceneFromKit(kit: Kit, label: string): CanvasScene {
  const assets = kit.assets.filter((asset) => asset.safetyStatus !== "blocked" && asset.licenseStatus !== "do_not_use");
  const pick = (predicate: (asset: Kit["assets"][number]) => boolean) => assets.find(predicate);
  const backdrop = pick((asset) => asset.category === "backgrounds");
  const face = pick((asset) => asset.category === "face-organs");
  const object = pick((asset) => ["crypto-objects", "office-objects", "ui-elements"].includes(asset.category));
  const caption = pick((asset) => asset.category === "text-snippets");
  const effect = pick((asset) => asset.category === "effects");
  const nodes: CanvasScene["nodes"] = [];
  const add = (asset: Kit["assets"][number] | undefined, x: number, y: number, width: number, height: number, rotation = 0, opacity = 1) => {
    if (!asset) return;
    nodes.push({
      id: crypto.randomUUID(),
      type: "asset",
      materialAssetId: asset.id,
      assetUrl: asset.assetUrl,
      name: asset.name,
      category: asset.category,
      x,
      y,
      width,
      height,
      rotation,
      opacity,
      scaleX: 1,
      scaleY: 1,
      inverted: false,
      grayscale: false,
    });
  };
  add(backdrop, 540, 540, 1080, 1080);
  add(face ?? object, 390, 470, 250, 250, -8);
  add(object, 660, 520, 230, 230, 10);
  add(effect, 540, 540, 1080, 1080, 0, 0.55);
  add(caption, 540, 780, 600, 90);
  nodes.push({
    id: crypto.randomUUID(),
    type: "text",
    text: label,
    x: 540,
    y: 155,
    fill: "#f4ecdf",
    fontSize: 42,
    strokeEnabled: true,
    rotation: 0,
    opacity: 1,
    scaleX: 1,
    scaleY: 1,
    inverted: false,
    grayscale: false,
  });
  return { version: 1, width: 1080, height: 1080, background: "#100b0e", nodes };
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
    startsAt: row.starts_at ?? row.started_at ?? null,
    endsAt: row.ends_at ?? null,
    mutationRevealsAt: row.mutation_reveals_at ?? null,
    votingStartsAt: row.voting_starts_at ?? row.voting_started_at ?? null,
    votingEndsAt: row.voting_ends_at ?? null,
    revealAt: row.reveal_at ?? null,
    finishedAt: row.finished_at,
    createdAt: row.created_at,
    resultPayload: row.result_payload,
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
    canvasScene: row.canvas_scene as CanvasScene,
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

async function fetchSupabaseKit(kitId: string): Promise<Kit> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return LOCAL_DEMO_KITS.find((kit) => kit.id === kitId) ?? DEMO_KIT;
  const { data: kit, error: kitError } = await supabase.from("kits").select("*").eq("id", kitId).single();
  if (kitError || !kit) {
    const localKit = LOCAL_DEMO_KITS.find((candidate) => candidate.id === kitId);
    if (localKit) return localKit;
    throw new Error(kitError?.message ?? "Kit was not found.");
  }
  const { data: assets, error: assetsError } = await supabase
    .from("kit_assets")
    .select("*")
    .eq("kit_id", kitId)
    .order("sort_order");
  if (assetsError) throw new Error(assetsError.message);
  if (!(assets ?? []).length) {
    const manifest = await getThemeManifest(kitId).catch(() => null);
    if (manifest) return themeManifestToKit(manifest);
  }
  return {
    id: kit.id,
    slug: kit.slug,
    name: kit.name,
    description: kit.description,
    visualStyle: kit.visual_style ?? null,
    licenseType: kit.license_type ?? null,
    publicationStatus: kit.publication_status ?? null,
    prompts: kit.prompt_bank?.length
      ? kit.prompt_bank
      : LOCAL_DEMO_KITS.find((candidate) => candidate.id === kit.id)?.prompts ?? [],
    mutationRules: kit.mutation_rules?.length
      ? kit.mutation_rules
      : LOCAL_DEMO_KITS.find((candidate) => candidate.id === kit.id)?.mutationRules ?? [],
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

function bundleForLocal(db: LocalDb, battle: Battle): BattleBundle {
  return {
    battle,
    kit: db.kits.find((kit) => kit.id === battle.kitId) ?? DEMO_KIT,
    players: db.players.filter((player) => player.battleId === battle.id),
    submissions: db.submissions.filter((submission) => submission.battleId === battle.id),
    votes: db.votes.filter((vote) => vote.battleId === battle.id),
  };
}

function advanceLocalRecord(db: LocalDb, stored: Battle) {
  const bundle = bundleForLocal(db, stored);
  const voters = new Set(bundle.votes.map((vote) => vote.voterId));
  const next = advanceBattleLifecycle(stored, {
    entriesProcessed: true,
    allEligibleVotesIn:
      bundle.submissions.length < MIN_SCORABLE_SUBMISSIONS ||
      (bundle.submissions.length > 0 && voters.size >= bundle.submissions.length),
  });
  if (next === stored) return { battle: stored, changed: false };
  if (next.status === "finished" && !next.resultPayload) {
    next.resultPayload = resultPayload({ ...bundle, battle: next });
  }
  const index = db.battles.findIndex((battle) => battle.id === stored.id);
  db.battles[index] = next;
  return { battle: next, changed: true };
}

export function backendLabel() {
  return isSupabaseConfigured() ? "SUPABASE LIVE" : "SHARED TEST SERVER";
}

export async function getAvailableKits(): Promise<Kit[]> {
  if (!isSupabaseConfigured()) return LOCAL_DEMO_KITS;
  const themeKits = await getPublishedThemeKits().catch(() => []);
  if (themeKits.length) return themeKits;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return LOCAL_DEMO_KITS;
  const { data, error } = await supabase.from("kits").select("id").order("created_at");
  if (error) throw new Error(error.message);
  return Promise.all((data ?? []).map((kit) => fetchSupabaseKit(kit.id)));
}

export async function createBattle(input: CreateBattleInput, user: GuestUser): Promise<Battle> {
  if (!isSupabaseConfigured()) {
    const response = await sharedRequest<RoomSeatResponse>("/api/game/rooms", {
      method: "POST",
      body: JSON.stringify({ input, user }),
    });
    saveRoomSeat(response.battle.id, response.battle.roomCode, response.seatToken);
    return response.battle;
  }
  const createdAt = new Date().toISOString();
  const roomCode = code();
  const supabase = getSupabaseBrowserClient();
  const kit = supabase
    ? await fetchSupabaseKit(input.kitId)
    : LOCAL_DEMO_KITS.find((candidate) => candidate.id === input.kitId) ?? DEMO_KIT;
  const safetyError = validateKitForRoom(kit, input);
  if (safetyError) throw new Error(safetyError);

  if (!supabase) {
    const db = readLocalDb();
    const battle: Battle = {
      id: crypto.randomUUID(),
      roomCode,
      title: input.title,
      prompt: input.prompt,
      durationSeconds: input.durationSeconds,
      maxPlayers: input.maxPlayers,
      kitId: input.kitId,
      hostUserId: user.id,
      isRanked: Boolean(input.isRanked),
      isWager: Boolean(input.isWager),
      status: "waiting",
      mutationRule: mutationRule(kit),
      startsAt: null,
      endsAt: null,
      mutationRevealsAt: null,
      votingStartsAt: null,
      votingEndsAt: null,
      revealAt: null,
      finishedAt: null,
      createdAt,
      resultPayload: null,
    };
    if (!db.kits.some((candidate) => candidate.id === kit.id)) db.kits.unshift(kit);
    db.battles.unshift(battle);
    db.players.push({
      id: crypto.randomUUID(),
      battleId: battle.id,
      userId: user.id,
      displayName: user.displayName,
      joinedAt: createdAt,
    });
    writeLocalDb(db);
    debugBattleCreate(battle, input.kitId);
    return battle;
  }

  const { data, error } = await supabase
    .from("battles")
    .insert({
      room_code: roomCode,
      title: input.title,
      prompt: input.prompt,
      duration_seconds: input.durationSeconds,
      max_players: input.maxPlayers,
      kit_id: input.kitId,
      host_user_id: user.id,
      is_ranked: Boolean(input.isRanked),
      is_wager: Boolean(input.isWager),
      mutation_rule: mutationRule(kit),
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Battle creation failed.");
  const { error: joinError } = await supabase.rpc("join_battle", { p_room_code: roomCode });
  if (joinError) throw new Error(joinError.message);
  const battle = mapBattle(data);
  debugBattleCreate(battle, input.kitId);
  return battle;
}

export async function createSoloBattle(input: SoloBattleInput, user: GuestUser): Promise<Battle> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    throw new Error("Solo Battle Simulator currently runs in local demo mode. Disable Supabase env vars for browser-only solo testing.");
  }
  const createdAt = new Date().toISOString();
  const nowTime = new Date(createdAt).getTime();
  const duration = input.durationSeconds ?? 24 * 60 * 60;
  const manifest = await getThemeManifest(input.kitId).catch(() => null);
  const kit = LOCAL_DEMO_KITS.find((candidate) => candidate.id === input.kitId) ?? (manifest ? themeManifestToKit(manifest) : DEMO_KIT);
  const db = readLocalDb();
  const battle: Battle = {
    id: crypto.randomUUID(),
    roomCode: code(),
    title: "SOLO_TEST Surgery",
    prompt: input.prompt,
    durationSeconds: duration,
    maxPlayers: Math.max(4, input.fakeOpponents + 1),
    kitId: input.kitId,
    hostUserId: user.id,
    isRanked: false,
    isWager: false,
    status: "creating",
    mutationRule: mutationRule(kit),
    startsAt: createdAt,
    endsAt: new Date(nowTime + duration * 1000).toISOString(),
    mutationRevealsAt: new Date(nowTime + Math.ceil(duration / 2) * 1000).toISOString(),
    votingStartsAt: null,
    votingEndsAt: null,
    revealAt: null,
    finishedAt: null,
    createdAt,
    resultPayload: null,
  };
  if (!db.kits.some((candidate) => candidate.id === kit.id)) db.kits.unshift(kit);
  db.battles.unshift(battle);
  db.players.push({
    id: crypto.randomUUID(),
    battleId: battle.id,
    userId: user.id,
    displayName: user.displayName,
    joinedAt: createdAt,
  });
  for (let index = 0; index < input.fakeOpponents; index += 1) {
    db.players.push({
      id: crypto.randomUUID(),
      battleId: battle.id,
      userId: fakeUserId(),
      displayName: fakeAlias(index),
      joinedAt: createdAt,
    });
  }
  writeLocalDb(db);
  if (input.packMode === "suggested") {
    await runIntelligenceSafely("solo engine pack", async () => {
      const suggestion = await suggestBattlePack(battle.kitId, {
        entryMode: "casual",
        prompt: battle.prompt,
        seed: battle.id,
      });
      await persistBattlePack({
        battleId: battle.id,
        themeId: suggestion.manifest.theme.id,
        mode: "engine_suggested",
        seed: `${battle.kitId}::${battle.prompt}::${battle.id}`,
        manifest: suggestion.manifest,
        selections: suggestion.packAssets.map((packAsset) => ({
          materialAssetId: packAsset.materialAssetId,
          themeSectionId: packAsset.themeSectionId,
          sectionName: packAsset.sectionName,
          asset: packAsset.asset,
        })),
      });
    });
  } else if (input.packMode !== "all") {
    await generateBattlePack({
      battleId: battle.id,
      themeId: battle.kitId,
      mode: "random_seeded",
      entryMode: "casual",
    }).catch((cause) => console.warn("[Meme Surgery] solo pack generation failed; using theme assets.", cause));
  }
  debugBattleCreate(battle, input.kitId);
  return battle;
}

export async function joinBattle(roomCode: string, user: GuestUser): Promise<Battle> {
  if (!isSupabaseConfigured()) {
    const response = await sharedRequest<RoomSeatResponse>(`/api/game/rooms/${encodeURIComponent(roomCode.trim())}/join`, {
      method: "POST",
      body: JSON.stringify(user),
    });
    saveRoomSeat(response.battle.id, response.battle.roomCode, response.seatToken);
    return response.battle;
  }
  const normalizedCode = roomCode.trim().toUpperCase();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const battle = db.battles.find((item) => item.roomCode === normalizedCode);
    if (!battle) throw new Error("Room code not found.");
    const joinError = validateBattleJoin(battle, db.players, user.id);
    if (joinError) throw new Error(joinError);
    db.players.push({
      id: crypto.randomUUID(),
      battleId: battle.id,
      userId: user.id,
      displayName: user.displayName,
      joinedAt: new Date().toISOString(),
    });
    writeLocalDb(db);
    return battle;
  }

  const { data, error } = await supabase.rpc("join_battle", { p_room_code: normalizedCode });
  if (error || !data) throw new Error(error?.message ?? "Could not join room.");
  return mapBattle(data);
}

export async function leaveBattle(battle: Battle, user: GuestUser) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const record = db.battles.find((item) => item.id === battle.id);
    if (!record || record.status !== "waiting") throw new Error("You cannot leave after countdown starts.");
    if (record.hostUserId === user.id) record.status = "cancelled";
    db.players = db.players.filter(
      (player) => !(player.battleId === battle.id && player.userId === user.id),
    );
    writeLocalDb(db);
    return;
  }
  const { error } = await supabase.rpc("leave_battle", { p_battle_id: battle.id });
  if (error) throw new Error(error.message);
}

export async function loadBattle(battleIdOrRoomCode: string): Promise<BattleBundle | null> {
  if (!isSupabaseConfigured()) {
    const seatToken = getRoomSeat(battleIdOrRoomCode);
    const response = await fetch(`/api/game/rooms/${encodeURIComponent(battleIdOrRoomCode)}`, {
      cache: "no-store",
      headers: seatToken ? { Authorization: `Bearer ${seatToken}` } : undefined,
    });
    if (response.status === 404) return null;
    const payload = await response.json() as BattleBundle & { error?: string };
    if (!response.ok) throw new Error(payload.error ?? "Could not load room.");
    return payload;
  }
  const normalizedCode = battleIdOrRoomCode.trim().toUpperCase();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const stored = db.battles.find((item) => item.id === battleIdOrRoomCode || item.roomCode === normalizedCode);
    if (!stored) return null;
    const { battle, changed } = advanceLocalRecord(db, stored);
    if (changed) writeLocalDb(db);
    const bundle = bundleForLocal(db, battle);
    return { ...bundle, kit: await getBattlePackKit(battle.id, bundle.kit) };
  }

  const query = supabase.from("battles").select("*");
  const { data: battleRow, error } = isUuidLike(battleIdOrRoomCode)
    ? await query.eq("id", battleIdOrRoomCode).maybeSingle()
    : await query.eq("room_code", normalizedCode).maybeSingle();
  if (error || !battleRow) return null;
  const [players, submissions, votes, kit] = await Promise.all([
    supabase.from("battle_players").select("*, users(display_name)").eq("battle_id", battleRow.id),
    supabase.from("submissions").select("*").eq("battle_id", battleRow.id),
    supabase.from("votes").select("*").eq("battle_id", battleRow.id),
    fetchSupabaseKit(battleRow.kit_id),
  ]);
  if (players.error) throw new Error(players.error.message);
  if (submissions.error) throw new Error(submissions.error.message);
  if (votes.error) throw new Error(votes.error.message);
  return {
    battle: mapBattle(battleRow),
    kit: await getBattlePackKit(battleRow.id, kit),
    players: (players.data ?? []).map(mapPlayer),
    submissions: (submissions.data ?? []).map(mapSubmission),
    votes: (votes.data ?? []).map(mapVote),
  };
}

export async function listFinishedBattles(): Promise<BattleBundle[]> {
  if (!isSupabaseConfigured()) return sharedRequest<BattleBundle[]>("/api/game/rooms?status=finished");
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const finished = readLocalDb().battles.filter((battle) => battle.status === "finished");
    return (await Promise.all(finished.map((battle) => loadBattle(battle.roomCode)))).filter(
      (bundle): bundle is BattleBundle => Boolean(bundle),
    );
  }
  const { data, error } = await supabase
    .from("battles")
    .select("room_code")
    .eq("status", "finished")
    .order("finished_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (
    await Promise.all((data ?? []).map((battle) => loadBattle(battle.room_code)))
  ).filter((bundle): bundle is BattleBundle => Boolean(bundle));
}

export async function listOpenBattles(): Promise<BattleBundle[]> {
  if (!isSupabaseConfigured()) return sharedRequest<BattleBundle[]>("/api/game/rooms?status=open");
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const open = readLocalDb().battles.filter((battle) =>
      ["waiting", "countdown", "creating", "mutation_revealed"].includes(battle.status),
    );
    return (await Promise.all(open.map((battle) => loadBattle(battle.roomCode)))).filter(
      (bundle): bundle is BattleBundle => Boolean(bundle),
    );
  }
  const { data, error } = await supabase
    .from("battles")
    .select("room_code")
    .in("status", ["waiting", "countdown", "creating", "mutation_revealed"])
    .order("created_at", { ascending: false })
    .limit(24);
  if (error) throw new Error(error.message);
  return (
    await Promise.all((data ?? []).map((battle) => loadBattle(battle.room_code)))
  ).filter((bundle): bundle is BattleBundle => Boolean(bundle));
}

export async function startBattle(battle: Battle, user: GuestUser) {
  if (battle.hostUserId !== user.id) throw new Error("Only the host can start the procedure.");
  if (!isSupabaseConfigured()) {
    await sharedRequest(`/api/game/rooms/${encodeURIComponent(battle.id)}/actions`, {
      method: "POST",
      headers: seatHeaders(battle.id),
      body: JSON.stringify({ action: "start" }),
    });
    return;
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const record = db.battles.find((item) => item.id === battle.id);
    if (!record) throw new Error("Battle was not found.");
    if (process.env.NODE_ENV === "production" && db.players.filter((player) => player.battleId === battle.id).length < 4) {
      throw new Error("Four operators are required to start.");
    }
    const transition = transitionBattle(record, "countdown", { actor: "host" });
    if (!transition.ok) throw new Error(transition.reason);
    Object.assign(record, transition.battle);
    writeLocalDb(db);
    await generateBattlePack({
      battleId: record.id,
      themeId: record.kitId,
      mode: "random_seeded",
      entryMode: record.isRanked ? "ranked" : "casual",
    });
    return;
  }
  const { error } = await supabase.rpc("start_battle", { p_battle_id: battle.id });
  if (error) throw new Error(error.message);
  await generateBattlePack({
    battleId: battle.id,
    themeId: battle.kitId,
    mode: "random_seeded",
    entryMode: battle.isRanked ? "ranked" : "casual",
  });
}

export async function synchronizeBattle(battle: Battle) {
  if (!isSupabaseConfigured()) {
    await sharedRequest(`/api/game/rooms/${encodeURIComponent(battle.id)}`);
    return;
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const stored = db.battles.find((item) => item.id === battle.id);
    if (!stored) throw new Error("Battle was not found.");
    const { battle: advanced, changed } = advanceLocalRecord(db, stored);
    if (changed) {
      writeLocalDb(db);
      if (advanced.status === "finished") {
        await runIntelligenceSafely("finalize local battle", () => finalizeBattleIntelligenceFromBundle(bundleForLocal(db, advanced)));
      }
    }
    return;
  }
  const { error } = await supabase.rpc("finalize_battle", { p_battle_id: battle.id });
  if (error) throw new Error(error.message);
  await runIntelligenceSafely("finalize battle", () => finalizeBattleIntelligence(battle.id));
}

function dataUrlBlob(dataUrl: string) {
  const [header, contents] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)?.[1] ?? "image/png";
  const bytes = Uint8Array.from(atob(contents), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: mime });
}

export async function submitCanvas(
  battle: Battle,
  user: GuestUser,
  canvasScene: CanvasScene,
  pngDataUrl: string,
  placedAssetIds: string[] = [],
) {
  if (!isSupabaseConfigured()) {
    return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battle.id)}/submit`, {
      method: "POST",
      headers: seatHeaders(battle.id),
      body: JSON.stringify({ scene: canvasScene, image: pngDataUrl, placedAssetIds }),
    });
    return;
  }
  const submittedAt = new Date().toISOString();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const record = db.battles.find((item) => item.id === battle.id);
    if (!record || !canSubmitEntry(record)) throw new Error("Submission window is closed.");
    if (!db.players.some((player) => player.battleId === battle.id && player.userId === user.id)) {
      throw new Error("You are not in this battle.");
    }
    const kit = db.kits.find((candidate) => candidate.id === record.kitId) ?? DEMO_KIT;
    const invalidAsset = canvasScene.nodes.find((node) => {
      if (node.type !== "asset") return false;
      const asset = kit.assets.find((candidate) => candidate.assetUrl === node.assetUrl);
      return !asset || !assetIsAllowedInRoom(asset, record);
    });
    if (invalidAsset) throw new Error("Scene contains a material that is not cleared for this room.");
    const existing = db.submissions.find(
      (submission) => submission.battleId === battle.id && submission.userId === user.id,
    );
    const submission: Submission = {
      id: existing?.id ?? crypto.randomUUID(),
      battleId: battle.id,
      userId: user.id,
      canvasScene,
      imageUrl: URL.createObjectURL(dataUrlBlob(pngDataUrl)),
      submittedAt,
    };
    db.submissions = db.submissions.filter((item) => item.id !== submission.id);
    db.submissions.push(submission);
    writeLocalDb(db);
    const context = captureContextForSubmission(record, user.id, kit, submittedAt);
    await runIntelligenceSafely("record usage", () => recordSubmissionAssetUsage(submission.id, canvasScene, context, placedAssetIds));
    await runIntelligenceSafely("compute metrics", () => computeSubmissionMetrics(submission.id, canvasScene, context));
    return;
  }

  const path = `${battle.id}/${user.id}/submission.png`;
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, dataUrlBlob(pngDataUrl), { contentType: "image/png", upsert: true });
  if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
  const imageUrl = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
  const { data, error } = await supabase.rpc("submit_entry", {
    p_battle_id: battle.id,
    p_canvas_scene: canvasScene,
    p_image_url: imageUrl,
    p_chain_payload: {
      schemaVersion: 1,
      battleId: battle.id,
      creatorId: user.id,
      imageUrl,
      scene: canvasScene,
    },
  });
  if (error) throw new Error(error.message);
  if (data?.id) {
    await runIntelligenceSafely("record usage", () => recordSubmissionAssetUsage(data.id, canvasScene, undefined, placedAssetIds));
    await runIntelligenceSafely("compute metrics", () => computeSubmissionMetrics(data.id, canvasScene));
  }
}

export async function castVotes(
  bundle: BattleBundle,
  user: GuestUser,
  choices: Partial<Record<Medal, string>>,
) {
  if (!isSupabaseConfigured()) {
    return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(bundle.battle.id)}/vote`, {
      method: "POST",
      headers: seatHeaders(bundle.battle.id),
      body: JSON.stringify({ choices }),
    });
    return;
  }
  if (!choices.gold || !choices.silver || !choices.bronze) throw new Error("Place all three medals.");
  const completeChoices = { gold: choices.gold, silver: choices.silver, bronze: choices.bronze };
  const ballotError = validateBallot(
    bundle.submissions,
    user.id,
    completeChoices,
    bundle.votes.some((vote) => vote.voterId === user.id),
  );
  if (ballotError) throw new Error(ballotError);
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    if (!canSubmitVote(bundle.battle)) throw new Error("Voting is not open.");
    const db = readLocalDb();
    db.votes.push(
      ...(Object.entries(completeChoices) as [Medal, string][]).map(([medal, submissionId]) => ({
        id: crypto.randomUUID(),
        battleId: bundle.battle.id,
        voterId: user.id,
        submissionId,
        medal,
        points: medalPoints(medal),
        createdAt: new Date().toISOString(),
      })),
    );
    writeLocalDb(db);
    await synchronizeBattle(bundle.battle);
    return;
  }

  const { error } = await supabase.rpc("submit_vote", {
    p_battle_id: bundle.battle.id,
    p_gold_submission_id: completeChoices.gold,
    p_silver_submission_id: completeChoices.silver,
    p_bronze_submission_id: completeChoices.bronze,
  });
  if (error) throw new Error(error.message);
}

export async function recordDevnetStake(battle: Battle, walletAddress: string, txSignature: string, rawTransaction?: string) {
  if (isSupabaseConfigured()) throw new Error("Devnet wager rooms currently use the hosted shared-room backend.");
  return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battle.id)}/economy`, {
    method: "POST",
    headers: seatHeaders(battle.id),
    body: JSON.stringify({ action: "stake", walletAddress, txSignature, rawTransaction }),
  });
}

export async function recordDevnetSettlement(battle: Battle, txSignature: string, rawTransaction?: string) {
  if (isSupabaseConfigured()) throw new Error("Devnet wager rooms currently use the hosted shared-room backend.");
  return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battle.id)}/economy`, {
    method: "POST",
    headers: seatHeaders(battle.id),
    body: JSON.stringify({ action: "settle", txSignature, rawTransaction }),
  });
}

export function devToolsEnabled() {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEV_TOOLS_ENABLED === "true";
}

export type SharedTestSettings = {
  durationSeconds: number;
  votingSeconds: number;
  maxPlayers: number;
  minimumPlayers: number;
  testMode: boolean;
};

export async function updateBattleTestSettings(battleId: string, user: GuestUser, settings: Partial<SharedTestSettings>) {
  return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battleId)}`, {
    method: "PATCH",
    headers: seatHeaders(battleId),
    body: JSON.stringify({ settings }),
  });
}

export async function runBattleTestAction(
  battleId: string,
  user: GuestUser,
  action: "extend" | "end" | "end-voting",
) {
  return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battleId)}/actions`, {
    method: "POST",
    headers: seatHeaders(battleId),
    body: JSON.stringify({ action }),
  });
}

export async function setBattleReady(battleId: string, ready: boolean) {
  return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battleId)}/actions`, {
    method: "POST",
    headers: seatHeaders(battleId),
    body: JSON.stringify({ action: "ready", ready }),
  });
}

export async function rematchBattle(battleId: string) {
  return sharedRequest<BattleBundle>(`/api/game/rooms/${encodeURIComponent(battleId)}/actions`, {
    method: "POST",
    headers: seatHeaders(battleId),
    body: JSON.stringify({ action: "rematch" }),
  });
}

export async function postBattleMessage(battleId: string, body: string) {
  return sharedRequest(`/api/game/rooms/${encodeURIComponent(battleId)}/messages`, {
    method: "POST",
    headers: seatHeaders(battleId),
    body: JSON.stringify({ body }),
  });
}

export async function loadBattleDraft(battleId: string) {
  return sharedRequest<{ scene: CanvasScene; updatedAt: string } | null>(`/api/game/rooms/${encodeURIComponent(battleId)}/draft`, {
    headers: seatHeaders(battleId),
  });
}

export async function saveBattleDraft(battleId: string, scene: CanvasScene, image: string, expectedRoundId?: string) {
  return sharedRequest<{ saved: true }>(`/api/game/rooms/${encodeURIComponent(battleId)}/draft`, {
    method: "PUT",
    headers: seatHeaders(battleId),
    body: JSON.stringify({ scene, image, expectedRoundId }),
  });
}

function requireLocalDevDb() {
  if (!devToolsEnabled()) throw new Error("Dev controls are disabled.");
  if (getSupabaseBrowserClient()) {
    throw new Error("Browser solo dev controls are local-demo only.");
  }
  return readLocalDb();
}

export async function devAddFakePlayersToBattle(battleId: string, count = 1) {
  const db = requireLocalDevDb();
  const battle = db.battles.find((candidate) => candidate.id === battleId);
  if (!battle) throw new Error("Battle not found.");
  const createdAt = new Date().toISOString();
  const existing = db.players.filter((player) => player.battleId === battleId).length;
  for (let index = 0; index < count; index += 1) {
    db.players.push({
      id: crypto.randomUUID(),
      battleId,
      userId: fakeUserId(),
      displayName: fakeAlias(existing + index),
      joinedAt: createdAt,
    });
  }
  battle.maxPlayers = Math.max(battle.maxPlayers, db.players.filter((player) => player.battleId === battleId).length);
  writeLocalDb(db);
}

export async function generateFakeSubmission(battleId: string, fakePlayerId: string, options: { label?: string } = {}) {
  const db = requireLocalDevDb();
  const battle = db.battles.find((candidate) => candidate.id === battleId);
  if (!battle) throw new Error("Battle not found.");
  const baseKit = db.kits.find((candidate) => candidate.id === battle.kitId) ?? DEMO_KIT;
  const kit = await getBattlePackKit(battle.id, baseKit);
  const label = options.label ?? `FAKE SURGERY #${db.submissions.filter((submission) => submission.battleId === battleId).length + 1}`;
  const scene = sceneFromKit(kit, label);
  const existing = db.submissions.find((submission) => submission.battleId === battleId && submission.userId === fakePlayerId);
  const submission: Submission = {
    id: existing?.id ?? crypto.randomUUID(),
    battleId,
    userId: fakePlayerId,
    canvasScene: scene,
    imageUrl: placeholderImage(label),
    submittedAt: new Date().toISOString(),
  };
  db.submissions = db.submissions.filter((entry) => entry.id !== submission.id);
  db.submissions.push(submission);
  writeLocalDb(db);
  const context = captureContextForSubmission(battle, fakePlayerId, kit, submission.submittedAt);
  await runIntelligenceSafely("record fake usage", () => recordSubmissionAssetUsage(submission.id, scene, context));
  await runIntelligenceSafely("compute fake metrics", () => computeSubmissionMetrics(submission.id, scene, context));
  return submission;
}

export async function devGenerateFakeSubmissions(battleId: string) {
  const db = requireLocalDevDb();
  const submitted = new Set(db.submissions.filter((submission) => submission.battleId === battleId).map((submission) => submission.userId));
  const fakePlayers = db.players.filter((player) => player.battleId === battleId && player.userId.startsWith("fake:") && !submitted.has(player.userId));
  const created: Submission[] = [];
  for (const player of fakePlayers) {
    created.push(await generateFakeSubmission(battleId, player.userId, { label: player.displayName }));
  }
  return created;
}

export async function devForceBattlePhase(battleId: string, target: "creating" | "voting" | "finished") {
  const db = requireLocalDevDb();
  const battle = db.battles.find((candidate) => candidate.id === battleId);
  if (!battle) throw new Error("Battle not found.");
  const nowIso = new Date().toISOString();
  if (target === "creating") {
    Object.assign(battle, {
      status: "creating",
      startsAt: nowIso,
      endsAt: new Date(Date.now() + battle.durationSeconds * 1000).toISOString(),
      mutationRevealsAt: new Date(Date.now() + Math.ceil(battle.durationSeconds / 2) * 1000).toISOString(),
      votingStartsAt: null,
      votingEndsAt: null,
      revealAt: null,
      finishedAt: null,
      resultPayload: null,
    } satisfies Partial<Battle>);
    db.votes = db.votes.filter((vote) => vote.battleId !== battleId);
  } else if (target === "voting") {
    Object.assign(battle, {
      status: "voting",
      votingStartsAt: nowIso,
      votingEndsAt: new Date(Date.now() + 90_000).toISOString(),
      revealAt: null,
      finishedAt: null,
    } satisfies Partial<Battle>);
  } else {
    const bundle = bundleForLocal(db, battle);
    Object.assign(battle, {
      status: "finished",
      revealAt: battle.revealAt ?? nowIso,
      finishedAt: nowIso,
      resultPayload: resultPayload(bundle),
    } satisfies Partial<Battle>);
  }
  writeLocalDb(db);
  if (target === "finished") {
    await runIntelligenceSafely("finalize forced battle", () => finalizeBattleIntelligenceFromBundle(bundleForLocal(db, battle)));
  }
}

export async function devAutoFillFakeVotes(battleId: string) {
  const db = requireLocalDevDb();
  const submissions = db.submissions.filter((submission) => submission.battleId === battleId);
  if (submissions.length < 4) throw new Error("At least four submissions are required.");
  const existingVoters = new Set(db.votes.filter((vote) => vote.battleId === battleId).map((vote) => vote.voterId));
  const medals: Medal[] = ["gold", "silver", "bronze"];
  submissions.forEach((own) => {
    if (!own.userId.startsWith("fake:") || existingVoters.has(own.userId)) return;
    const targets = submissions.filter((candidate) => candidate.userId !== own.userId).slice(0, 3);
    targets.forEach((target, index) => {
      db.votes.push({
        id: crypto.randomUUID(),
        battleId,
        voterId: own.userId,
        submissionId: target.id,
        medal: medals[index],
        points: medalPoints(medals[index]),
        createdAt: new Date().toISOString(),
      });
    });
  });
  writeLocalDb(db);
}

export async function devExtendTimer(battleId: string, seconds = 120) {
  const db = requireLocalDevDb();
  const battle = db.battles.find((candidate) => candidate.id === battleId);
  if (!battle) throw new Error("Battle not found.");
  battle.endsAt = new Date(Date.now() + seconds * 1000).toISOString();
  if (battle.status === "submitting_locked" || battle.status === "voting") battle.status = "creating";
  writeLocalDb(db);
}

export async function devEndTimerNow(battleId: string) {
  const db = requireLocalDevDb();
  const battle = db.battles.find((candidate) => candidate.id === battleId);
  if (!battle) throw new Error("Battle not found.");
  battle.endsAt = new Date(Date.now() - 1000).toISOString();
  battle.status = "submitting_locked";
  writeLocalDb(db);
}

export function subscribeToBattle(battleId: string, onUpdate: () => void) {
  if (!isSupabaseConfigured()) {
    const interval = window.setInterval(onUpdate, 650);
    return () => window.clearInterval(interval);
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    window.addEventListener(LOCAL_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(LOCAL_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }
  const channel = supabase
    .channel(`battle-${battleId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "battles", filter: `id=eq.${battleId}` }, onUpdate)
    .on("postgres_changes", { event: "*", schema: "public", table: "battle_players", filter: `battle_id=eq.${battleId}` }, onUpdate)
    .on("postgres_changes", { event: "*", schema: "public", table: "submissions", filter: `battle_id=eq.${battleId}` }, onUpdate)
    .on("postgres_changes", { event: "*", schema: "public", table: "votes", filter: `battle_id=eq.${battleId}` }, onUpdate)
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
