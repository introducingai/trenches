"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { computeEngineStats, type EngineBattleInput } from "@/lib/intelligence/chemistry-engine";
import { upsertAssetEngineStats, upsertAssetPairStats } from "@/lib/intelligence/stats-store";
import { calculateRanking } from "./ranking";
import { getBattlePackKit, getMaterialAssets, getThemeManifest, getThemes, normalizeSectionCategory, themeManifestToKit } from "./material-bank";
import type {
  AssetAnalysis,
  AssetPerformanceRollup,
  AssetCategory,
  Battle,
  BattleBundle,
  BattleAssetUsage,
  BattlePackAsset,
  CanvasScene,
  MaterialAsset,
  MutationPerformanceRollup,
  MutationRulePerformance,
  PromptPerformance,
  PromptPerformanceRollup,
  Submission,
  SubmissionMetrics,
  ThemeManifest,
  Vote,
} from "./types";

const ANALYSIS_KEY = "meme-surgery:intelligence:asset-analysis-v1";
const USAGE_KEY = "meme-surgery:intelligence:asset-usage-v1";
const METRICS_KEY = "meme-surgery:intelligence:submission-metrics-v1";
const ASSET_ROLLUP_KEY = "meme-surgery:intelligence:asset-rollups-v1";
const PROMPT_ROLLUP_KEY = "meme-surgery:intelligence:prompt-rollups-v1";
const MUTATION_ROLLUP_KEY = "meme-surgery:intelligence:mutation-rollups-v1";
const PROMPT_KEY = "meme-surgery:intelligence:prompt-performance-v1";
const MUTATION_KEY = "meme-surgery:intelligence:mutation-performance-v1";
const FEEDBACK_STORAGE_KEY = "meme-surgery-kit-lab-feedback-v1";
// Local-mode metadata for the engine replay: per-battle finish time and offered pack assets,
// which local usage/metrics rows alone cannot reconstruct.
const ENGINE_HISTORY_KEY = "meme-surgery:intelligence:engine-history-v1";

type Row = Record<string, any>;
type LocalIntelligenceDb = {
  analysis: AssetAnalysis[];
  usage: BattleAssetUsage[];
  metrics: SubmissionMetrics[];
  assetRollups: AssetPerformanceRollup[];
  promptRollups: PromptPerformanceRollup[];
  mutationRollups: MutationPerformanceRollup[];
  prompts: PromptPerformance[];
  mutations: MutationRulePerformance[];
};

export type AssetUsageStats = {
  materialAssetId: string;
  timesUsed: number;
  wins: number;
  podiums: number;
  winRate: number;
  podiumRate: number;
  averageRank: number | null;
};

export type AssetIntelligenceSummary = {
  asset: MaterialAsset;
  latestAnalysis: AssetAnalysis | null;
  usage: AssetUsageStats;
};

export type ThemeHealth = {
  themeId: string;
  title: string;
  assetCount: number;
  sectionBalance: Array<{ sectionName: string; sectionType: string; count: number }>;
  overusedAssets: AssetUsageStats[];
  underusedAssets: AssetUsageStats[];
  bestPerformingAssets: AssetUsageStats[];
  worstPerformingAssets: AssetUsageStats[];
  bestPrompts: PromptPerformance[];
  weakPrompts: PromptPerformance[];
  mutationPerformance: MutationRulePerformance[];
};

export type IntelligenceDashboard = {
  totals: {
    themes: number;
    assets: number;
    analyzedAssets: number;
    capturedUsageRows: number;
    measuredSubmissions: number;
  };
  topWinningAssets: AssetUsageStats[];
  mostUsedAssets: AssetUsageStats[];
  unusedAssets: Array<{ id: string; name: string; themeIds: string[] }>;
  bestPrompts: PromptPerformanceRollup[];
  bestMutations: MutationPerformanceRollup[];
};

function now() {
  return new Date().toISOString();
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    window.localStorage.removeItem(key);
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function localDb(): LocalIntelligenceDb {
  return {
    analysis: readJson<AssetAnalysis[]>(ANALYSIS_KEY, []),
    usage: readJson<BattleAssetUsage[]>(USAGE_KEY, []),
    metrics: readJson<SubmissionMetrics[]>(METRICS_KEY, []),
    assetRollups: readJson<AssetPerformanceRollup[]>(ASSET_ROLLUP_KEY, []),
    promptRollups: readJson<PromptPerformanceRollup[]>(PROMPT_ROLLUP_KEY, []),
    mutationRollups: readJson<MutationPerformanceRollup[]>(MUTATION_ROLLUP_KEY, []),
    prompts: readJson<PromptPerformance[]>(PROMPT_KEY, []),
    mutations: readJson<MutationRulePerformance[]>(MUTATION_KEY, []),
  };
}

function writeLocalDb(db: LocalIntelligenceDb) {
  writeJson(ANALYSIS_KEY, db.analysis);
  writeJson(USAGE_KEY, db.usage);
  writeJson(METRICS_KEY, db.metrics);
  writeJson(ASSET_ROLLUP_KEY, db.assetRollups);
  writeJson(PROMPT_ROLLUP_KEY, db.promptRollups);
  writeJson(MUTATION_ROLLUP_KEY, db.mutationRollups);
  writeJson(PROMPT_KEY, db.prompts);
  writeJson(MUTATION_KEY, db.mutations);
}

function mapAnalysis(row: Row): AssetAnalysis {
  return {
    id: row.id,
    materialAssetId: row.material_asset_id,
    modelName: row.model_name,
    analysisType: row.analysis_type,
    labels: row.labels ?? [],
    description: row.description ?? null,
    dominantColors: row.dominant_colors ?? [],
    detectedText: row.detected_text ?? null,
    hasFace: row.has_face ?? false,
    hasTransparency: row.has_transparency ?? false,
    visualComplexityScore: row.visual_complexity_score === null ? null : Number(row.visual_complexity_score),
    remixabilityScore: row.remixability_score === null ? null : Number(row.remixability_score),
    legibilityScore: row.legibility_score === null ? null : Number(row.legibility_score),
    safetyNotes: row.safety_notes ?? null,
    rawOutput: row.raw_output ?? {},
    createdAt: row.created_at,
  };
}

function analysisToRow(analysis: AssetAnalysis) {
  return {
    id: analysis.id,
    material_asset_id: analysis.materialAssetId,
    model_name: analysis.modelName,
    analysis_type: analysis.analysisType,
    labels: analysis.labels,
    description: analysis.description,
    dominant_colors: analysis.dominantColors,
    detected_text: analysis.detectedText,
    has_face: analysis.hasFace,
    has_transparency: analysis.hasTransparency,
    visual_complexity_score: analysis.visualComplexityScore,
    remixability_score: analysis.remixabilityScore,
    legibility_score: analysis.legibilityScore,
    safety_notes: analysis.safetyNotes,
    raw_output: analysis.rawOutput,
    created_at: analysis.createdAt,
  };
}

function mapUsage(row: Row): BattleAssetUsage {
  const transform = row.transform ?? {};
  return {
    id: row.id,
    battleId: row.battle_id,
    submissionId: row.submission_id,
    userId: row.user_id ?? null,
    materialAssetId: row.material_asset_id,
    themeId: row.theme_id ?? null,
    battlePackId: row.battle_pack_id ?? null,
    sectionName: row.section_name ?? null,
    layerIndex: row.layer_index ?? 0,
    x: Number(row.x ?? transform.x ?? 0),
    y: Number(row.y ?? transform.y ?? 0),
    width: row.width === null || row.width === undefined ? null : Number(row.width),
    height: row.height === null || row.height === undefined ? null : Number(row.height),
    scaleX: row.scale_x === null || row.scale_x === undefined ? null : Number(row.scale_x),
    scaleY: row.scale_y === null || row.scale_y === undefined ? null : Number(row.scale_y),
    rotation: row.rotation === null || row.rotation === undefined ? null : Number(row.rotation),
    opacity: row.opacity === null || row.opacity === undefined ? null : Number(row.opacity),
    flipX: row.flip_x ?? Number(transform.scaleX ?? 1) < 0,
    flipY: row.flip_y ?? Number(transform.scaleY ?? 1) < 0,
    filters: row.filters ?? {
      inverted: Boolean(transform.inverted),
      grayscale: Boolean(transform.grayscale),
    },
    usageKind: row.usage_kind === "picked" ? "picked" : "submitted",
    transform,
    createdAt: row.created_at,
  };
}

function usageToRow(usage: BattleAssetUsage) {
  return {
    id: usage.id,
    battle_id: usage.battleId,
    submission_id: usage.submissionId,
    user_id: usage.userId,
    material_asset_id: usage.materialAssetId,
    theme_id: usage.themeId,
    battle_pack_id: usage.battlePackId,
    section_name: usage.sectionName,
    layer_index: usage.layerIndex,
    x: usage.x,
    y: usage.y,
    width: usage.width,
    height: usage.height,
    scale_x: usage.scaleX,
    scale_y: usage.scaleY,
    rotation: usage.rotation,
    opacity: usage.opacity,
    flip_x: usage.flipX,
    flip_y: usage.flipY,
    filters: usage.filters,
    usage_kind: usage.usageKind,
    transform: usage.transform ?? {},
    created_at: usage.createdAt,
  };
}

function mapSubmissionMetrics(row: Row): SubmissionMetrics {
  return {
    id: row.id,
    submissionId: row.submission_id,
    battleId: row.battle_id,
    userId: row.user_id ?? null,
    themeId: row.theme_id ?? null,
    battlePackId: row.battle_pack_id ?? null,
    prompt: row.prompt ?? null,
    mutationRule: row.mutation_rule ?? null,
    totalAssetsUsed: row.total_assets_used ?? 0,
    uniqueSectionsUsed: row.unique_sections_used ?? 0,
    textLayersCount: row.text_layers_count ?? 0,
    imageLayersCount: row.image_layers_count ?? 0,
    effectsCount: row.effects_count ?? 0,
    submittedSecondsBeforeDeadline: row.submitted_seconds_before_deadline ?? null,
    finalRank: row.final_rank ?? null,
    totalPoints: row.total_points ?? 0,
    goldVotes: row.gold_votes ?? 0,
    silverVotes: row.silver_votes ?? 0,
    bronzeVotes: row.bronze_votes ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function metricsToRow(metrics: SubmissionMetrics) {
  return {
    id: metrics.id,
    submission_id: metrics.submissionId,
    battle_id: metrics.battleId,
    user_id: metrics.userId,
    theme_id: metrics.themeId,
    battle_pack_id: metrics.battlePackId,
    prompt: metrics.prompt,
    mutation_rule: metrics.mutationRule,
    total_assets_used: metrics.totalAssetsUsed,
    unique_sections_used: metrics.uniqueSectionsUsed,
    text_layers_count: metrics.textLayersCount,
    image_layers_count: metrics.imageLayersCount,
    effects_count: metrics.effectsCount,
    submitted_seconds_before_deadline: metrics.submittedSecondsBeforeDeadline,
    final_rank: metrics.finalRank,
    total_points: metrics.totalPoints,
    gold_votes: metrics.goldVotes,
    silver_votes: metrics.silverVotes,
    bronze_votes: metrics.bronzeVotes,
    created_at: metrics.createdAt,
    updated_at: metrics.updatedAt,
  };
}

function mapAssetRollup(row: Row): AssetPerformanceRollup {
  return {
    id: row.id,
    materialAssetId: row.material_asset_id,
    themeId: row.theme_id ?? null,
    timesUsed: row.times_used ?? 0,
    submissionsCount: row.submissions_count ?? 0,
    winsCount: row.wins_count ?? 0,
    podiumsCount: row.podiums_count ?? 0,
    avgRank: row.avg_rank === null || row.avg_rank === undefined ? null : Number(row.avg_rank),
    avgPoints: row.avg_points === null || row.avg_points === undefined ? null : Number(row.avg_points),
    lastUsedAt: row.last_used_at ?? null,
    updatedAt: row.updated_at,
  };
}

function mapPromptRollup(row: Row): PromptPerformanceRollup {
  return {
    id: row.id,
    themeId: row.theme_id ?? null,
    prompt: row.prompt,
    battlesCount: row.battles_count ?? 0,
    submissionsCount: row.submissions_count ?? 0,
    avgCompletionRate: row.avg_completion_rate === null || row.avg_completion_rate === undefined ? null : Number(row.avg_completion_rate),
    avgVoteSpread: row.avg_vote_spread === null || row.avg_vote_spread === undefined ? null : Number(row.avg_vote_spread),
    avgPointsPerSubmission: row.avg_points_per_submission === null || row.avg_points_per_submission === undefined ? null : Number(row.avg_points_per_submission),
    updatedAt: row.updated_at,
  };
}

function mapMutationRollup(row: Row): MutationPerformanceRollup {
  return {
    id: row.id,
    themeId: row.theme_id ?? null,
    mutationRule: row.mutation_rule,
    battlesCount: row.battles_count ?? 0,
    submissionsCount: row.submissions_count ?? 0,
    avgCompletionRate: row.avg_completion_rate === null || row.avg_completion_rate === undefined ? null : Number(row.avg_completion_rate),
    avgVoteSpread: row.avg_vote_spread === null || row.avg_vote_spread === undefined ? null : Number(row.avg_vote_spread),
    avgPointsPerSubmission: row.avg_points_per_submission === null || row.avg_points_per_submission === undefined ? null : Number(row.avg_points_per_submission),
    updatedAt: row.updated_at,
  };
}

function mapPrompt(row: Row): PromptPerformance {
  return {
    id: row.id,
    prompt: row.prompt,
    themeId: row.theme_id ?? null,
    battlesCount: row.battles_count ?? 0,
    avgSubmissions: row.avg_submissions === null ? null : Number(row.avg_submissions),
    avgVotes: row.avg_votes === null ? null : Number(row.avg_votes),
    avgCompletionRate: row.avg_completion_rate === null ? null : Number(row.avg_completion_rate),
    avgVoteSpread: row.avg_vote_spread === null ? null : Number(row.avg_vote_spread),
    notes: row.notes ?? null,
    updatedAt: row.updated_at,
  };
}

function mapMutation(row: Row): MutationRulePerformance {
  return {
    id: row.id,
    mutationRule: row.mutation_rule,
    themeId: row.theme_id ?? null,
    battlesCount: row.battles_count ?? 0,
    avgCompletionRate: row.avg_completion_rate === null ? null : Number(row.avg_completion_rate),
    avgVoteSpread: row.avg_vote_spread === null ? null : Number(row.avg_vote_spread),
    notes: row.notes ?? null,
    updatedAt: row.updated_at,
  };
}

function complexity(asset: MaterialAsset) {
  const tagScore = Math.min(40, asset.tags.length * 8);
  const sizeScore = asset.width && asset.height ? Math.min(40, Math.round(Math.log10(asset.width * asset.height) * 8)) : 18;
  const formatScore = asset.fileType.includes("svg") ? 12 : asset.fileType.includes("gif") ? 25 : 18;
  return Math.min(100, tagScore + sizeScore + formatScore);
}

function remixability(asset: MaterialAsset, visualComplexityScore: number) {
  let score = 50;
  if (asset.hasTransparency) score += 20;
  if (asset.tags.length) score += Math.min(15, asset.tags.length * 3);
  if (visualComplexityScore > 85) score -= 15;
  if (asset.safetyStatus !== "production_safe") score -= 8;
  return Math.max(0, Math.min(100, score));
}

function legibility(asset: MaterialAsset, visualComplexityScore: number) {
  if (asset.dominantFormat?.includes("caption") || asset.tags.includes("caption")) return Math.max(30, 100 - visualComplexityScore / 2);
  return Math.max(20, 90 - visualComplexityScore * 0.6);
}

export async function analyzeAssetBasic(assetId: string) {
  const asset = (await getMaterialAssets()).find((candidate) => candidate.id === assetId);
  if (!asset) throw new Error("Material asset not found.");
  const visualComplexityScore = complexity(asset);
  const analysis: AssetAnalysis = {
    id: crypto.randomUUID(),
    materialAssetId: asset.id,
    modelName: "meme-surgery-basic-v1",
    analysisType: "metadata_basic",
    labels: [
      asset.fileType,
      asset.dominantFormat ?? "unknown-format",
      ...asset.tags,
      asset.safetyStatus,
      asset.licenseStatus,
    ].filter(Boolean),
    description: `${asset.name} // ${asset.fileType}${asset.width && asset.height ? ` // ${asset.width}x${asset.height}` : ""}`,
    dominantColors: [],
    detectedText: null,
    hasFace: asset.tags.some((tag) => /face|head|character|wojak|goblin/i.test(tag)) || /face|wojak|goblin|trader/i.test(asset.name),
    hasTransparency: asset.hasTransparency,
    visualComplexityScore,
    remixabilityScore: remixability(asset, visualComplexityScore),
    legibilityScore: legibility(asset, visualComplexityScore),
    safetyNotes: asset.safetyStatus === "production_safe" ? null : `Safety status: ${asset.safetyStatus}`,
    rawOutput: {
      source: "material_assets metadata",
      fileType: asset.fileType,
      width: asset.width,
      height: asset.height,
      tags: asset.tags,
      category: asset.dominantFormat,
      noExternalAi: true,
    },
    createdAt: now(),
  };
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = localDb();
    db.analysis.unshift(analysis);
    writeLocalDb(db);
    return analysis;
  }
  const { data, error } = await supabase.from("asset_analysis").insert(analysisToRow(analysis)).select("*").single();
  if (error || !data) throw new Error(error?.message ?? "Asset analysis failed.");
  return mapAnalysis(data);
}

export async function getAssetAnalysis() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localDb().analysis;
  const { data, error } = await supabase.from("asset_analysis").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapAnalysis);
}

type CaptureContext = {
  submissionId: string;
  battleId: string;
  userId: string | null;
  themeId: string | null;
  battlePackId: string | null;
  prompt: string | null;
  mutationRule: string | null;
  endsAt: string | null;
  submittedAt: string | null;
  sectionByAsset: Map<string, string>;
};

export type SubmissionCaptureContextInput = Partial<Omit<CaptureContext, "submissionId" | "sectionByAsset">> & {
  sectionByAsset?: Map<string, string> | Record<string, string>;
};

function sceneFromUnknown(value: unknown): CanvasScene {
  const maybeScene = value as CanvasScene | null | undefined;
  return {
    version: maybeScene?.version ?? 1,
    width: maybeScene?.width ?? 1080,
    height: maybeScene?.height ?? 1080,
    background: maybeScene?.background ?? "#120507",
    nodes: Array.isArray(maybeScene?.nodes) ? maybeScene.nodes : [],
  };
}

function effectLike(sectionName: string | null | undefined, category: string | null | undefined) {
  return /effect|contaminant|overlay|scanline|glow|crack|censor/i.test(`${sectionName ?? ""} ${category ?? ""}`);
}

export function parseCanvasAssetUsage(scene: CanvasScene, context: CaptureContext): BattleAssetUsage[] {
  return scene.nodes.flatMap((node, layerIndex): BattleAssetUsage[] => {
    if (node.type !== "asset" || !node.materialAssetId) return [];
    const scaleX = node.scaleX ?? 1;
    const scaleY = node.scaleY ?? 1;
    return [{
      id: crypto.randomUUID(),
      battleId: context.battleId,
      submissionId: context.submissionId,
      userId: context.userId,
      materialAssetId: node.materialAssetId,
      themeId: context.themeId,
      battlePackId: context.battlePackId,
      sectionName: context.sectionByAsset.get(node.materialAssetId) ?? null,
      layerIndex,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
      scaleX,
      scaleY,
      rotation: node.rotation,
      opacity: node.opacity ?? 1,
      flipX: scaleX < 0,
      flipY: scaleY < 0,
      filters: {
        inverted: Boolean(node.inverted),
        grayscale: Boolean(node.grayscale),
      },
      usageKind: "submitted",
      transform: {
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        rotation: node.rotation,
        opacity: node.opacity ?? 1,
        scaleX,
        scaleY,
        inverted: Boolean(node.inverted),
        grayscale: Boolean(node.grayscale),
      },
      createdAt: now(),
    }];
  });
}

export function buildSubmissionMetrics(scene: CanvasScene, context: CaptureContext): SubmissionMetrics {
  const materialNodes = scene.nodes.filter(
    (node): node is Extract<CanvasScene["nodes"][number], { type: "asset" }> => node.type === "asset" && Boolean(node.materialAssetId),
  );
  const sectionNames = new Set(
    materialNodes.map((node) => context.sectionByAsset.get(node.materialAssetId ?? "") ?? node.category).filter(Boolean),
  );
  const submittedSecondsBeforeDeadline = context.endsAt && context.submittedAt
    ? Math.max(0, Math.floor((new Date(context.endsAt).getTime() - new Date(context.submittedAt).getTime()) / 1000))
    : null;
  return {
    id: crypto.randomUUID(),
    submissionId: context.submissionId,
    battleId: context.battleId,
    userId: context.userId,
    themeId: context.themeId,
    battlePackId: context.battlePackId,
    prompt: context.prompt,
    mutationRule: context.mutationRule,
    totalAssetsUsed: materialNodes.length,
    uniqueSectionsUsed: sectionNames.size,
    textLayersCount: scene.nodes.filter((node) => node.type === "text").length,
    imageLayersCount: materialNodes.length,
    effectsCount: materialNodes.filter((node) =>
      effectLike(context.sectionByAsset.get(node.materialAssetId ?? ""), node.category),
    ).length,
    submittedSecondsBeforeDeadline,
    finalRank: null,
    totalPoints: 0,
    goldVotes: 0,
    silverVotes: 0,
    bronzeVotes: 0,
    createdAt: now(),
    updatedAt: now(),
  };
}

function mergeCaptureContext(base: CaptureContext, input?: SubmissionCaptureContextInput): CaptureContext {
  if (!input) return base;
  const sectionByAsset = input.sectionByAsset
    ? input.sectionByAsset instanceof Map
      ? input.sectionByAsset
      : new Map(Object.entries(input.sectionByAsset))
    : base.sectionByAsset;
  return {
    ...base,
    ...input,
    submissionId: base.submissionId,
    sectionByAsset,
  };
}

async function loadCaptureContext(submissionId: string, canvasJson?: CanvasScene, input?: SubmissionCaptureContextInput) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    if (!canvasJson) return null;
    const context = mergeCaptureContext({
      submissionId,
      battleId: "local",
      userId: null,
      themeId: null,
      battlePackId: null,
      prompt: null,
      mutationRule: null,
      endsAt: null,
      submittedAt: now(),
      sectionByAsset: new Map(),
    }, input);
    return { scene: canvasJson, context };
  }
  const submissionResult = await supabase
    .from("submissions")
    .select("id,battle_id,user_id,canvas_scene,submitted_at")
    .eq("id", submissionId)
    .single();
  if (submissionResult.error || !submissionResult.data) throw new Error(submissionResult.error?.message ?? "Submission not found.");
  const submission = submissionResult.data;
  const battleResult = await supabase
    .from("battles")
    .select("id,kit_id,prompt,mutation_rule,ends_at")
    .eq("id", submission.battle_id)
    .single();
  if (battleResult.error || !battleResult.data) throw new Error(battleResult.error?.message ?? "Battle not found.");
  const packResult = await supabase.from("battle_packs").select("id,theme_id").eq("battle_id", submission.battle_id).maybeSingle();
  if (packResult.error) throw new Error(packResult.error.message);
  const battlePackId = packResult.data?.id ?? null;
  const sectionByAsset = new Map<string, string>();
  if (battlePackId) {
    const packAssets = await supabase
      .from("battle_pack_assets")
      .select("material_asset_id,section_name")
      .eq("battle_pack_id", battlePackId);
    if (packAssets.error) throw new Error(packAssets.error.message);
    (packAssets.data ?? []).forEach((entry: Row) => {
      if (entry.material_asset_id) sectionByAsset.set(entry.material_asset_id, entry.section_name);
    });
  }
  const context = mergeCaptureContext({
    submissionId: submission.id,
    battleId: submission.battle_id,
    userId: submission.user_id ?? null,
    themeId: packResult.data?.theme_id ?? null,
    battlePackId,
    prompt: battleResult.data.prompt ?? null,
    mutationRule: battleResult.data.mutation_rule ?? null,
    endsAt: battleResult.data.ends_at ?? null,
    submittedAt: submission.submitted_at ?? null,
    sectionByAsset,
  }, input);
  return { scene: canvasJson ?? sceneFromUnknown(submission.canvas_scene), context };
}

/**
 * Picked-but-removed assets become minimal `usage_kind='picked'` rows so pick rate
 * and survival rate can be derived. Assets still in the submitted scene are recorded
 * as `submitted` rows only; a submitted row implies the asset was picked.
 */
export function buildPickedUsageRows(
  placedAssetIds: string[],
  scene: CanvasScene,
  context: CaptureContext,
): BattleAssetUsage[] {
  const survivingIds = new Set(
    scene.nodes.flatMap((node) => node.type === "asset" && node.materialAssetId ? [node.materialAssetId] : []),
  );
  return Array.from(new Set(placedAssetIds))
    .filter((assetId) => !survivingIds.has(assetId))
    .map((assetId) => ({
      id: crypto.randomUUID(),
      battleId: context.battleId,
      submissionId: context.submissionId,
      userId: context.userId,
      materialAssetId: assetId,
      themeId: context.themeId,
      battlePackId: context.battlePackId,
      sectionName: context.sectionByAsset.get(assetId) ?? null,
      layerIndex: 0,
      x: 0,
      y: 0,
      width: null,
      height: null,
      scaleX: null,
      scaleY: null,
      rotation: null,
      opacity: null,
      flipX: false,
      flipY: false,
      filters: {},
      usageKind: "picked",
      transform: {},
      createdAt: now(),
    }));
}

export async function recordSubmissionAssetUsage(
  submissionId: string,
  canvasJson?: CanvasScene,
  context?: SubmissionCaptureContextInput,
  placedAssetIds: string[] = [],
) {
  const capture = await loadCaptureContext(submissionId, canvasJson, context);
  if (!capture) return [];
  const rows = [
    ...parseCanvasAssetUsage(capture.scene, capture.context),
    ...buildPickedUsageRows(placedAssetIds, capture.scene, capture.context),
  ];
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = localDb();
    db.usage = [...db.usage.filter((entry) => entry.submissionId !== submissionId), ...rows];
    writeLocalDb(db);
    return rows;
  }
  await supabase.from("battle_asset_usage").delete().eq("submission_id", submissionId);
  if (!rows.length) return [];
  const { data, error } = await supabase.from("battle_asset_usage").insert(rows.map(usageToRow)).select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapUsage);
}

export async function computeSubmissionMetrics(submissionId: string, canvasJson?: CanvasScene, context?: SubmissionCaptureContextInput) {
  const capture = await loadCaptureContext(submissionId, canvasJson, context);
  if (!capture) return null;
  const metrics = buildSubmissionMetrics(capture.scene, capture.context);
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = localDb();
    db.metrics = [metrics, ...db.metrics.filter((entry) => entry.submissionId !== submissionId)];
    writeLocalDb(db);
    return metrics;
  }
  await supabase.from("submission_metrics").delete().eq("submission_id", submissionId);
  const { data, error } = await supabase.from("submission_metrics").insert(metricsToRow(metrics)).select("*").single();
  if (error || !data) throw new Error(error?.message ?? "Submission metrics failed.");
  return mapSubmissionMetrics(data);
}

async function loadBattleBundleRows(battleId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const [battle, players, submissions, votes] = await Promise.all([
    supabase.from("battles").select("*").eq("id", battleId).single(),
    supabase.from("battle_players").select("*, users(display_name)").eq("battle_id", battleId),
    supabase.from("submissions").select("*").eq("battle_id", battleId),
    supabase.from("votes").select("*").eq("battle_id", battleId),
  ]);
  if (battle.error || !battle.data) throw new Error(battle.error?.message ?? "Battle not found.");
  if (players.error) throw new Error(players.error.message);
  if (submissions.error) throw new Error(submissions.error.message);
  if (votes.error) throw new Error(votes.error.message);
  const battleRow = battle.data;
  return {
    battle: {
      id: battleRow.id,
      roomCode: battleRow.room_code,
      title: battleRow.title,
      prompt: battleRow.prompt,
      durationSeconds: battleRow.duration_seconds,
      maxPlayers: battleRow.max_players,
      kitId: battleRow.kit_id,
      hostUserId: battleRow.host_user_id,
      isRanked: battleRow.is_ranked ?? false,
      isWager: battleRow.is_wager ?? false,
      status: battleRow.status,
      mutationRule: battleRow.mutation_rule,
      startsAt: battleRow.starts_at,
      endsAt: battleRow.ends_at,
      mutationRevealsAt: battleRow.mutation_reveals_at,
      votingStartsAt: battleRow.voting_starts_at,
      votingEndsAt: battleRow.voting_ends_at,
      revealAt: battleRow.reveal_at,
      finishedAt: battleRow.finished_at,
      createdAt: battleRow.created_at,
      resultPayload: battleRow.result_payload,
    } satisfies Battle,
    players: (players.data ?? []).map((player: Row) => ({
      id: player.id,
      battleId: player.battle_id,
      userId: player.user_id,
      displayName: player.users?.display_name ?? player.display_name ?? "Operator",
      joinedAt: player.joined_at,
    })),
    submissions: (submissions.data ?? []).map((submission: Row) => ({
      id: submission.id,
      battleId: submission.battle_id,
      userId: submission.user_id,
      canvasScene: submission.canvas_scene,
      imageUrl: submission.image_url,
      submittedAt: submission.submitted_at,
    })),
    votes: (votes.data ?? []).map((vote: Row) => ({
      id: vote.id,
      battleId: vote.battle_id,
      voterId: vote.voter_id,
      submissionId: vote.submission_id,
      medal: vote.medal,
      points: vote.points,
      createdAt: vote.created_at,
    })),
  };
}

function voteSpread(votes: Vote[], submissions: Submission[]) {
  if (!submissions.length) return 0;
  const points = submissions.map((submission) =>
    votes.filter((vote) => vote.submissionId === submission.id).reduce((sum, vote) => sum + vote.points, 0),
  );
  return Math.max(...points) - Math.min(...points);
}

async function upsertPromptPerformance(
  prompt: string,
  themeId: string | null,
  stats: Pick<PromptPerformance, "avgSubmissions" | "avgVotes" | "avgCompletionRate" | "avgVoteSpread">,
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = localDb();
    const existing = db.prompts.find((entry) => entry.prompt === prompt && entry.themeId === themeId);
    const next: PromptPerformance = {
      id: existing?.id ?? crypto.randomUUID(),
      prompt,
      themeId,
      battlesCount: (existing?.battlesCount ?? 0) + 1,
      ...stats,
      notes: existing?.notes ?? null,
      updatedAt: now(),
    };
    db.prompts = [next, ...db.prompts.filter((entry) => entry.id !== next.id)];
    writeLocalDb(db);
    return next;
  }
  const existing = await supabase.from("prompt_performance").select("*").eq("prompt", prompt).eq("theme_id", themeId).maybeSingle();
  const previous = existing.data ? mapPrompt(existing.data) : null;
  const battlesCount = (previous?.battlesCount ?? 0) + 1;
  const row = {
    id: previous?.id ?? crypto.randomUUID(),
    prompt,
    theme_id: themeId,
    battles_count: battlesCount,
    avg_submissions: stats.avgSubmissions,
    avg_votes: stats.avgVotes,
    avg_completion_rate: stats.avgCompletionRate,
    avg_vote_spread: stats.avgVoteSpread,
    notes: previous?.notes ?? null,
    updated_at: now(),
  };
  const { data, error } = await supabase.from("prompt_performance").upsert(row, { onConflict: "prompt,theme_id" }).select("*").single();
  if (error || !data) throw new Error(error?.message ?? "Prompt performance update failed.");
  return mapPrompt(data);
}

async function upsertMutationPerformance(
  mutationRule: string,
  themeId: string | null,
  stats: Pick<MutationRulePerformance, "avgCompletionRate" | "avgVoteSpread">,
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = localDb();
    const existing = db.mutations.find((entry) => entry.mutationRule === mutationRule && entry.themeId === themeId);
    const next: MutationRulePerformance = {
      id: existing?.id ?? crypto.randomUUID(),
      mutationRule,
      themeId,
      battlesCount: (existing?.battlesCount ?? 0) + 1,
      ...stats,
      notes: existing?.notes ?? null,
      updatedAt: now(),
    };
    db.mutations = [next, ...db.mutations.filter((entry) => entry.id !== next.id)];
    writeLocalDb(db);
    return next;
  }
  const existing = await supabase.from("mutation_rule_performance").select("*").eq("mutation_rule", mutationRule).eq("theme_id", themeId).maybeSingle();
  const previous = existing.data ? mapMutation(existing.data) : null;
  const row = {
    id: previous?.id ?? crypto.randomUUID(),
    mutation_rule: mutationRule,
    theme_id: themeId,
    battles_count: (previous?.battlesCount ?? 0) + 1,
    avg_completion_rate: stats.avgCompletionRate,
    avg_vote_spread: stats.avgVoteSpread,
    notes: previous?.notes ?? null,
    updated_at: now(),
  };
  const { data, error } = await supabase.from("mutation_rule_performance").upsert(row, { onConflict: "mutation_rule,theme_id" }).select("*").single();
  if (error || !data) throw new Error(error?.message ?? "Mutation performance update failed.");
  return mapMutation(data);
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export function calculateIntelligenceRollups(allUsages: BattleAssetUsage[], metrics: SubmissionMetrics[]) {
  // Picked-but-removed rows feed pick/survival rates only; rollups count submitted usage.
  const usages = allUsages.filter((usage) => usage.usageKind !== "picked");
  const metricsBySubmission = new Map(metrics.map((entry) => [entry.submissionId, entry]));
  const assetGroups = new Map<string, BattleAssetUsage[]>();
  usages.forEach((usage) => {
    const key = `${usage.themeId ?? "none"}:${usage.materialAssetId}`;
    assetGroups.set(key, [...(assetGroups.get(key) ?? []), usage]);
  });
  const assetRollups: AssetPerformanceRollup[] = Array.from(assetGroups.values()).map((entries) => {
    const first = entries[0];
    const submissionIds = Array.from(new Set(entries.map((entry) => entry.submissionId)));
    const rankedMetrics = submissionIds
      .map((submissionId) => metricsBySubmission.get(submissionId))
      .filter((entry): entry is SubmissionMetrics => Boolean(entry));
    const lastUsedAt = entries
      .map((entry) => entry.createdAt)
      .sort()
      .at(-1) ?? null;
    return {
      id: crypto.randomUUID(),
      materialAssetId: first.materialAssetId,
      themeId: first.themeId,
      timesUsed: entries.length,
      submissionsCount: submissionIds.length,
      winsCount: rankedMetrics.filter((entry) => entry.finalRank === 1).length,
      podiumsCount: rankedMetrics.filter((entry) => entry.finalRank !== null && entry.finalRank <= 3).length,
      avgRank: average(rankedMetrics.flatMap((entry) => entry.finalRank === null ? [] : [entry.finalRank])),
      avgPoints: average(rankedMetrics.map((entry) => entry.totalPoints)),
      lastUsedAt,
      updatedAt: now(),
    };
  });

  const promptGroups = new Map<string, SubmissionMetrics[]>();
  const mutationGroups = new Map<string, SubmissionMetrics[]>();
  metrics.forEach((entry) => {
    if (entry.prompt) {
      const key = `${entry.themeId ?? "none"}:${entry.prompt}`;
      promptGroups.set(key, [...(promptGroups.get(key) ?? []), entry]);
    }
    if (entry.mutationRule) {
      const key = `${entry.themeId ?? "none"}:${entry.mutationRule}`;
      mutationGroups.set(key, [...(mutationGroups.get(key) ?? []), entry]);
    }
  });
  const spreadByBattle = (entries: SubmissionMetrics[]) =>
    Array.from(new Set(entries.map((entry) => entry.battleId))).map((battleId) => {
      const battleMetrics = entries.filter((entry) => entry.battleId === battleId);
      const points = battleMetrics.map((entry) => entry.totalPoints);
      return points.length ? Math.max(...points) - Math.min(...points) : 0;
    });
  const promptRollups: PromptPerformanceRollup[] = Array.from(promptGroups.values()).map((entries) => ({
    id: crypto.randomUUID(),
    themeId: entries[0].themeId,
    prompt: entries[0].prompt ?? "",
    battlesCount: new Set(entries.map((entry) => entry.battleId)).size,
    submissionsCount: entries.length,
    avgCompletionRate: null,
    avgVoteSpread: average(spreadByBattle(entries)),
    avgPointsPerSubmission: average(entries.map((entry) => entry.totalPoints)),
    updatedAt: now(),
  }));
  const mutationRollups: MutationPerformanceRollup[] = Array.from(mutationGroups.values()).map((entries) => ({
    id: crypto.randomUUID(),
    themeId: entries[0].themeId,
    mutationRule: entries[0].mutationRule ?? "",
    battlesCount: new Set(entries.map((entry) => entry.battleId)).size,
    submissionsCount: entries.length,
    avgCompletionRate: null,
    avgVoteSpread: average(spreadByBattle(entries)),
    avgPointsPerSubmission: average(entries.map((entry) => entry.totalPoints)),
    updatedAt: now(),
  }));
  return { assetRollups, promptRollups, mutationRollups };
}

function enrichCompletionRate<T extends PromptPerformanceRollup | MutationPerformanceRollup>(
  rollups: T[],
  metrics: SubmissionMetrics[],
  battleSizes: Map<string, number>,
): T[] {
  return rollups.map((rollup) => {
    const related = metrics.filter((entry) =>
      entry.themeId === rollup.themeId &&
      ("prompt" in rollup ? entry.prompt === rollup.prompt : entry.mutationRule === rollup.mutationRule),
    );
    const completions = Array.from(new Set(related.map((entry) => entry.battleId))).flatMap((battleId) => {
      const denominator = battleSizes.get(battleId);
      if (!denominator) return [];
      return [related.filter((entry) => entry.battleId === battleId).length / denominator];
    });
    return { ...rollup, avgCompletionRate: average(completions) };
  });
}

type EngineBattleMeta = { finishedAt: string | null; offeredAssetIds: string[] };
type EngineHistoryEntry = { battleId: string; finishedAt: string; offeredAssetIds: string[] };

/**
 * Rebuild Living Pack Engine inputs from captured usage and metrics rows.
 * Only battles whose metrics carry final ranks (i.e. finalized battles) are replayed.
 */
export function assembleEngineBattles(
  usages: BattleAssetUsage[],
  metrics: SubmissionMetrics[],
  battleMeta: Map<string, EngineBattleMeta>,
): EngineBattleInput[] {
  const metricsByBattle = new Map<string, SubmissionMetrics[]>();
  metrics.forEach((entry) => {
    metricsByBattle.set(entry.battleId, [...(metricsByBattle.get(entry.battleId) ?? []), entry]);
  });
  const usageBySubmission = new Map<string, BattleAssetUsage[]>();
  usages.forEach((usage) => {
    usageBySubmission.set(usage.submissionId, [...(usageBySubmission.get(usage.submissionId) ?? []), usage]);
  });
  return Array.from(metricsByBattle.entries()).flatMap(([battleId, battleMetrics]): EngineBattleInput[] => {
    if (!battleMetrics.some((entry) => entry.finalRank !== null)) return [];
    const meta = battleMeta.get(battleId);
    const finishedAt = meta?.finishedAt
      ?? battleMetrics.map((entry) => entry.updatedAt).sort().at(-1)
      ?? now();
    return [{
      battleId,
      finishedAt,
      offeredAssetIds: meta?.offeredAssetIds ?? [],
      entries: battleMetrics.map((entry) => {
        const rows = usageBySubmission.get(entry.submissionId) ?? [];
        return {
          submissionId: entry.submissionId,
          points: entry.totalPoints,
          assets: rows
            .filter((row) => row.usageKind !== "picked")
            .map((row) => ({
              materialAssetId: row.materialAssetId,
              width: row.width,
              height: row.height,
              scaleX: row.scaleX,
              scaleY: row.scaleY,
              opacity: row.opacity,
              layerIndex: row.layerIndex,
            })),
          pickedOnlyAssetIds: rows
            .filter((row) => row.usageKind === "picked")
            .map((row) => row.materialAssetId),
        };
      }),
    }];
  });
}

async function persistEngineComputation(battles: EngineBattleInput[]) {
  if (!battles.length) return;
  const computation = computeEngineStats(battles);
  await upsertAssetEngineStats(computation.assetStats);
  await upsertAssetPairStats(computation.pairStats);
}

async function updateLocalEngine(historyUpsert?: EngineHistoryEntry) {
  const history = readJson<Record<string, EngineHistoryEntry>>(ENGINE_HISTORY_KEY, {});
  if (historyUpsert) {
    history[historyUpsert.battleId] = historyUpsert;
    writeJson(ENGINE_HISTORY_KEY, history);
  }
  const db = localDb();
  const battleMeta = new Map<string, EngineBattleMeta>(Object.values(history).map((entry) => [
    entry.battleId,
    { finishedAt: entry.finishedAt, offeredAssetIds: entry.offeredAssetIds },
  ]));
  await persistEngineComputation(assembleEngineBattles(db.usage, db.metrics, battleMeta));
}

async function updateSupabaseEngine(supabase: NonNullable<ReturnType<typeof getSupabaseBrowserClient>>) {
  const [battlesResult, packsResult, packAssetsResult, usageResult, metricsResult] = await Promise.all([
    supabase.from("battles").select("id,finished_at").eq("status", "finished"),
    supabase.from("battle_packs").select("id,battle_id"),
    supabase.from("battle_pack_assets").select("battle_pack_id,material_asset_id"),
    supabase.from("battle_asset_usage").select("*"),
    supabase.from("submission_metrics").select("*"),
  ]);
  const failed = [battlesResult, packsResult, packAssetsResult, usageResult, metricsResult].find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  const assetsByPack = new Map<string, string[]>();
  (packAssetsResult.data ?? []).forEach((row: Row) => {
    if (!row.material_asset_id) return;
    assetsByPack.set(row.battle_pack_id, [...(assetsByPack.get(row.battle_pack_id) ?? []), row.material_asset_id]);
  });
  const battleMeta = new Map<string, EngineBattleMeta>();
  (battlesResult.data ?? []).forEach((row: Row) => {
    battleMeta.set(row.id, { finishedAt: row.finished_at ?? null, offeredAssetIds: [] });
  });
  (packsResult.data ?? []).forEach((row: Row) => {
    if (!row.battle_id) return;
    const meta = battleMeta.get(row.battle_id);
    if (meta) meta.offeredAssetIds = assetsByPack.get(row.id) ?? [];
  });
  await persistEngineComputation(assembleEngineBattles(
    (usageResult.data ?? []).map(mapUsage),
    (metricsResult.data ?? []).map(mapSubmissionMetrics),
    battleMeta,
  ));
}

/** Engine learning must never break finalize; failures are logged and swallowed. */
async function runEngineSafely(work: () => Promise<void>) {
  try {
    await work();
  } catch (cause) {
    console.warn("[Meme Intelligence] living pack engine update", cause);
  }
}

export async function finalizeBattleIntelligence(battleId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = localDb();
    const rollups = calculateIntelligenceRollups(db.usage, db.metrics);
    db.assetRollups = rollups.assetRollups;
    db.promptRollups = rollups.promptRollups;
    db.mutationRollups = rollups.mutationRollups;
    writeLocalDb(db);
    await runEngineSafely(() => updateLocalEngine());
    return rollups;
  }
  const bundle = await loadBattleBundleRows(battleId);
  if (!bundle) return null;
  await Promise.all(bundle.submissions.map((submission) =>
    computeSubmissionMetrics(submission.id, submission.canvasScene).catch(() => null),
  ));
  const ranking = calculateRanking({
    ...bundle,
    kit: themeManifestToKit({
      theme: {
        id: bundle.battle.kitId,
        title: "Intelligence Kit",
        slug: "intelligence-kit",
        description: null,
        culturalContext: null,
        status: "published",
        promptBank: [],
        mutationRules: [],
        createdAt: now(),
        updatedAt: now(),
      },
      sections: [],
    }),
  });
  const rankBySubmission = new Map(ranking.map((entry, index) => [entry.submission.id, { ...entry, rank: index + 1 }]));
  const metricsResult = await supabase.from("submission_metrics").select("*").eq("battle_id", battleId);
  if (metricsResult.error) throw new Error(metricsResult.error.message);
  const updatedMetrics = (metricsResult.data ?? []).map(mapSubmissionMetrics).map((metrics) => {
    const ranked = rankBySubmission.get(metrics.submissionId);
    return {
      ...metrics,
      finalRank: ranked?.rank ?? null,
      totalPoints: ranked?.points ?? 0,
      goldVotes: ranked?.medals.gold ?? 0,
      silverVotes: ranked?.medals.silver ?? 0,
      bronzeVotes: ranked?.medals.bronze ?? 0,
      updatedAt: now(),
    };
  });
  if (updatedMetrics.length) {
    const { error } = await supabase
      .from("submission_metrics")
      .upsert(updatedMetrics.map(metricsToRow), { onConflict: "submission_id" });
    if (error) throw new Error(error.message);
  }
  const themeId = updatedMetrics[0]?.themeId ?? null;
  const [usageResult, allMetricsResult, battleRowsResult] = await Promise.all([
    themeId
      ? supabase.from("battle_asset_usage").select("*").eq("theme_id", themeId)
      : supabase.from("battle_asset_usage").select("*"),
    themeId
      ? supabase.from("submission_metrics").select("*").eq("theme_id", themeId)
      : supabase.from("submission_metrics").select("*"),
    supabase.from("battles").select("id,max_players").eq("kit_id", themeId),
  ]);
  if (usageResult.error) throw new Error(usageResult.error.message);
  if (allMetricsResult.error) throw new Error(allMetricsResult.error.message);
  if (battleRowsResult.error) throw new Error(battleRowsResult.error.message);
  const allUsages = (usageResult.data ?? []).map(mapUsage);
  const allMetrics = (allMetricsResult.data ?? []).map(mapSubmissionMetrics);
  const battleSizes = new Map((battleRowsResult.data ?? []).map((row: Row) => [row.id, Number(row.max_players ?? 0)]));
  const rollups = calculateIntelligenceRollups(allUsages, allMetrics);
  rollups.promptRollups = enrichCompletionRate(rollups.promptRollups, allMetrics, battleSizes);
  rollups.mutationRollups = enrichCompletionRate(rollups.mutationRollups, allMetrics, battleSizes);
  if (rollups.assetRollups.length) {
    const { error } = await supabase.from("asset_performance_rollups").upsert(rollups.assetRollups.map((entry) => ({
      id: entry.id,
      material_asset_id: entry.materialAssetId,
      theme_id: entry.themeId,
      times_used: entry.timesUsed,
      submissions_count: entry.submissionsCount,
      wins_count: entry.winsCount,
      podiums_count: entry.podiumsCount,
      avg_rank: entry.avgRank,
      avg_points: entry.avgPoints,
      last_used_at: entry.lastUsedAt,
      updated_at: entry.updatedAt,
    })), { onConflict: "material_asset_id,theme_id" });
    if (error) throw new Error(error.message);
  }
  if (rollups.promptRollups.length) {
    const { error } = await supabase.from("prompt_performance_rollups").upsert(rollups.promptRollups.map((entry) => ({
      id: entry.id,
      theme_id: entry.themeId,
      prompt: entry.prompt,
      battles_count: entry.battlesCount,
      submissions_count: entry.submissionsCount,
      avg_completion_rate: entry.avgCompletionRate,
      avg_vote_spread: entry.avgVoteSpread,
      avg_points_per_submission: entry.avgPointsPerSubmission,
      updated_at: entry.updatedAt,
    })), { onConflict: "theme_id,prompt" });
    if (error) throw new Error(error.message);
  }
  if (rollups.mutationRollups.length) {
    const { error } = await supabase.from("mutation_performance_rollups").upsert(rollups.mutationRollups.map((entry) => ({
      id: entry.id,
      theme_id: entry.themeId,
      mutation_rule: entry.mutationRule,
      battles_count: entry.battlesCount,
      submissions_count: entry.submissionsCount,
      avg_completion_rate: entry.avgCompletionRate,
      avg_vote_spread: entry.avgVoteSpread,
      avg_points_per_submission: entry.avgPointsPerSubmission,
      updated_at: entry.updatedAt,
    })), { onConflict: "theme_id,mutation_rule" });
    if (error) throw new Error(error.message);
  }
  await runEngineSafely(() => updateSupabaseEngine(supabase));
  return rollups;
}

export async function finalizeBattleIntelligenceFromBundle(bundle: BattleBundle) {
  const supabase = getSupabaseBrowserClient();
  if (supabase) return finalizeBattleIntelligence(bundle.battle.id);
  await Promise.all(bundle.submissions.map((submission) =>
    computeSubmissionMetrics(submission.id, submission.canvasScene, {
      battleId: bundle.battle.id,
      userId: submission.userId,
      themeId: bundle.battle.themeId ?? bundle.kit.themeId ?? bundle.battle.kitId,
      battlePackId: bundle.battle.battlePackId ?? bundle.kit.battlePackId ?? null,
      prompt: bundle.battle.prompt,
      mutationRule: bundle.battle.mutationRule,
      endsAt: bundle.battle.endsAt,
      submittedAt: submission.submittedAt,
      sectionByAsset: new Map(bundle.kit.assets.map((asset) => [
        asset.id,
        asset.sectionName ?? asset.sectionSlug ?? asset.category,
      ])),
    }).catch(() => null),
  ));
  const ranking = calculateRanking(bundle);
  const rankBySubmission = new Map(ranking.map((entry, index) => [entry.submission.id, { ...entry, rank: index + 1 }]));
  const db = localDb();
  db.metrics = db.metrics.map((metrics) => {
    if (metrics.battleId !== bundle.battle.id) return metrics;
    const ranked = rankBySubmission.get(metrics.submissionId);
    return {
      ...metrics,
      finalRank: ranked?.rank ?? null,
      totalPoints: ranked?.points ?? 0,
      goldVotes: ranked?.medals.gold ?? 0,
      silverVotes: ranked?.medals.silver ?? 0,
      bronzeVotes: ranked?.medals.bronze ?? 0,
      updatedAt: now(),
    };
  });
  const rollups = calculateIntelligenceRollups(db.usage, db.metrics);
  db.assetRollups = rollups.assetRollups;
  db.promptRollups = rollups.promptRollups;
  db.mutationRollups = rollups.mutationRollups;
  writeLocalDb(db);
  await runEngineSafely(async () => {
    const packKit = await getBattlePackKit(bundle.battle.id, bundle.kit).catch(() => bundle.kit);
    const offeredAssetIds = packKit.battlePackId ? packKit.assets.map((asset) => asset.id) : [];
    await updateLocalEngine({
      battleId: bundle.battle.id,
      finishedAt: bundle.battle.finishedAt ?? now(),
      offeredAssetIds,
    });
  });
  return rollups;
}

export async function computeBattleStats(battleId: string) {
  await finalizeBattleIntelligence(battleId).catch(() => undefined);
  const bundle = await loadBattleBundleRows(battleId);
  if (!bundle) {
    return {
      completionRate: 0,
      voteSpread: 0,
      winningAssets: [] as string[],
      mostUsedAssets: [] as AssetUsageStats[],
      unusedAssets: [] as string[],
    };
  }
  const completionRate = bundle.players.length ? bundle.submissions.length / bundle.players.length : 0;
  const spread = voteSpread(bundle.votes, bundle.submissions);
  const ranking = calculateRanking({
    ...bundle,
    kit: themeManifestToKit({
      theme: {
        id: bundle.battle.kitId,
        title: "Intelligence Kit",
        slug: "intelligence-kit",
        description: null,
        culturalContext: null,
        status: "published",
        promptBank: [],
        mutationRules: [],
        createdAt: now(),
        updatedAt: now(),
      },
      sections: [],
    }),
  });
  const winner = ranking[0];
  const usage = await getAssetUsageStats();
  const winningAssets = winner
    ? winner.submission.canvasScene.nodes
        .flatMap((node: CanvasScene["nodes"][number]) => node.type === "asset" && node.materialAssetId ? [node.materialAssetId] : [])
    : [];
  const used = new Set(bundle.submissions.flatMap((submission) =>
    submission.canvasScene.nodes
      .flatMap((node: CanvasScene["nodes"][number]) => node.type === "asset" && node.materialAssetId ? [node.materialAssetId] : []),
  ));
  const themeId = bundle.battle.kitId;
  const manifest = await getThemeManifest(themeId).catch(() => null);
  const allThemeAssets = manifest?.sections.flatMap((section) => section.assets.map((entry) => entry.materialAssetId)) ?? [];
  const unusedAssets = allThemeAssets.filter((assetId) => !used.has(assetId));
  const averages = {
    avgSubmissions: bundle.submissions.length,
    avgVotes: bundle.votes.length,
    avgCompletionRate: completionRate,
    avgVoteSpread: spread,
  };
  await upsertPromptPerformance(bundle.battle.prompt, themeId, averages);
  await upsertMutationPerformance(bundle.battle.mutationRule, themeId, {
    avgCompletionRate: completionRate,
    avgVoteSpread: spread,
  });
  return {
    completionRate,
    voteSpread: spread,
    winningAssets,
    mostUsedAssets: usage.sort((a, b) => b.timesUsed - a.timesUsed).slice(0, 10),
    unusedAssets,
  };
}

async function allUsages() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localDb().usage;
  const { data, error } = await supabase.from("battle_asset_usage").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapUsage);
}

export async function getAssetPerformanceRollups(themeId?: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localDb().assetRollups.filter((entry) => !themeId || entry.themeId === themeId);
  let query = supabase.from("asset_performance_rollups").select("*").order("times_used", { ascending: false });
  if (themeId) query = query.eq("theme_id", themeId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapAssetRollup);
}

export async function getPromptPerformanceRollups(themeId?: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localDb().promptRollups.filter((entry) => !themeId || entry.themeId === themeId);
  let query = supabase.from("prompt_performance_rollups").select("*").order("avg_points_per_submission", { ascending: false, nullsFirst: false });
  if (themeId) query = query.eq("theme_id", themeId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapPromptRollup);
}

export async function getMutationPerformanceRollups(themeId?: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localDb().mutationRollups.filter((entry) => !themeId || entry.themeId === themeId);
  let query = supabase.from("mutation_performance_rollups").select("*").order("avg_points_per_submission", { ascending: false, nullsFirst: false });
  if (themeId) query = query.eq("theme_id", themeId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapMutationRollup);
}

export async function getPromptPerformance(themeId?: string) {
  const supabase = getSupabaseBrowserClient();
  const rollups = await getPromptPerformanceRollups(themeId).catch(() => []);
  if (rollups.length) {
    return rollups.map((entry) => ({
      id: entry.id,
      prompt: entry.prompt,
      themeId: entry.themeId,
      battlesCount: entry.battlesCount,
      avgSubmissions: entry.submissionsCount,
      avgVotes: null,
      avgCompletionRate: entry.avgCompletionRate,
      avgVoteSpread: entry.avgVoteSpread,
      notes: null,
      updatedAt: entry.updatedAt,
    }));
  }
  if (!supabase) return localDb().prompts.filter((entry) => !themeId || entry.themeId === themeId);
  let query = supabase.from("prompt_performance").select("*").order("avg_completion_rate", { ascending: false });
  if (themeId) query = query.eq("theme_id", themeId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapPrompt);
}

export async function getMutationPerformance(themeId?: string) {
  const supabase = getSupabaseBrowserClient();
  const rollups = await getMutationPerformanceRollups(themeId).catch(() => []);
  if (rollups.length) {
    return rollups.map((entry) => ({
      id: entry.id,
      mutationRule: entry.mutationRule,
      themeId: entry.themeId,
      battlesCount: entry.battlesCount,
      avgCompletionRate: entry.avgCompletionRate,
      avgVoteSpread: entry.avgVoteSpread,
      notes: null,
      updatedAt: entry.updatedAt,
    }));
  }
  if (!supabase) return localDb().mutations.filter((entry) => !themeId || entry.themeId === themeId);
  let query = supabase.from("mutation_rule_performance").select("*").order("avg_completion_rate", { ascending: false });
  if (themeId) query = query.eq("theme_id", themeId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapMutation);
}

export async function getAssetUsageStats(): Promise<AssetUsageStats[]> {
  const rollups = await getAssetPerformanceRollups().catch(() => []);
  if (rollups.length) {
    return rollups.map((entry) => ({
      materialAssetId: entry.materialAssetId,
      timesUsed: entry.timesUsed,
      wins: entry.winsCount,
      podiums: entry.podiumsCount,
      winRate: entry.submissionsCount ? entry.winsCount / entry.submissionsCount : 0,
      podiumRate: entry.submissionsCount ? entry.podiumsCount / entry.submissionsCount : 0,
      averageRank: entry.avgRank,
    }));
  }
  const supabase = getSupabaseBrowserClient();
  const usage = (await allUsages()).filter((entry) => entry.usageKind !== "picked");
  const stats = new Map<string, AssetUsageStats>();
  const rankTotals = new Map<string, { total: number; count: number }>();
  usage.forEach((entry) => {
    const current = stats.get(entry.materialAssetId) ?? {
      materialAssetId: entry.materialAssetId,
      timesUsed: 0,
      wins: 0,
      podiums: 0,
      winRate: 0,
      podiumRate: 0,
      averageRank: null,
    };
    current.timesUsed += 1;
    stats.set(entry.materialAssetId, current);
  });
  if (supabase) {
    const { data } = await supabase
      .from("battles")
      .select("result_payload")
      .eq("status", "finished")
      .not("result_payload", "is", null);
    (data ?? []).forEach((row: Row) => {
      const ranking = Array.isArray(row.result_payload?.ranking) ? row.result_payload.ranking : [];
      ranking.forEach((entry: Row) => {
        const position = Number(entry.position);
        const nodes = Array.isArray(entry.scene?.nodes) ? entry.scene.nodes : [];
        const assetIds = new Set<string>(
          nodes
            .filter((node: Row) => node.type === "asset" && node.materialAssetId)
            .map((node: Row) => String(node.materialAssetId)),
        );
        assetIds.forEach((assetId) => {
          const current = stats.get(assetId) ?? {
            materialAssetId: assetId,
            timesUsed: 0,
            wins: 0,
            podiums: 0,
            winRate: 0,
            podiumRate: 0,
            averageRank: null,
          };
          if (position === 1) current.wins += 1;
          if (position <= 3) current.podiums += 1;
          const rank = rankTotals.get(assetId) ?? { total: 0, count: 0 };
          rank.total += position;
          rank.count += 1;
          rankTotals.set(assetId, rank);
          stats.set(assetId, current);
        });
      });
    });
  }
  return Array.from(stats.values()).map((entry) => {
    const rank = rankTotals.get(entry.materialAssetId);
    return {
      ...entry,
      winRate: entry.timesUsed ? entry.wins / entry.timesUsed : 0,
      podiumRate: entry.timesUsed ? entry.podiums / entry.timesUsed : 0,
      averageRank: rank?.count ? Math.round((rank.total / rank.count) * 10) / 10 : null,
    };
  });
}

export async function getAssetIntelligenceSummaries(): Promise<AssetIntelligenceSummary[]> {
  const [assets, analyses, usage] = await Promise.all([getMaterialAssets(), getAssetAnalysis(), getAssetUsageStats()]);
  return assets.map((asset) => ({
    asset,
    latestAnalysis: analyses.find((analysis) => analysis.materialAssetId === asset.id) ?? null,
    usage: usage.find((entry) => entry.materialAssetId === asset.id) ?? {
      materialAssetId: asset.id,
      timesUsed: 0,
      wins: 0,
      podiums: 0,
      winRate: 0,
      podiumRate: 0,
      averageRank: null,
    },
  }));
}

export async function getIntelligenceDashboard(): Promise<IntelligenceDashboard> {
  const supabase = getSupabaseBrowserClient();
  const [themes, assets, analyses, usageStats, prompts, mutations] = await Promise.all([
    getThemes().catch(() => []),
    getMaterialAssets().catch(() => []),
    getAssetAnalysis().catch(() => []),
    getAssetUsageStats().catch(() => []),
    getPromptPerformanceRollups().catch(() => []),
    getMutationPerformanceRollups().catch(() => []),
  ]);
  const themeIdsByAsset = new Map<string, Set<string>>();
  await Promise.all(themes.map(async (theme) => {
    const manifest = await getThemeManifest(theme.id).catch(() => null);
    manifest?.sections.forEach((section) => {
      section.assets.forEach((entry) => {
        const current = themeIdsByAsset.get(entry.materialAssetId) ?? new Set<string>();
        current.add(theme.id);
        themeIdsByAsset.set(entry.materialAssetId, current);
      });
    });
  }));
  const usedAssetIds = new Set(usageStats.filter((entry) => entry.timesUsed > 0).map((entry) => entry.materialAssetId));
  let measuredSubmissions = localDb().metrics.length;
  let capturedUsageRows = localDb().usage.length;
  if (supabase) {
    try {
      const result = await supabase.from("submission_metrics").select("id", { count: "exact", head: true });
      measuredSubmissions = result.count ?? 0;
    } catch {
      measuredSubmissions = 0;
    }
    try {
      const result = await supabase.from("battle_asset_usage").select("id", { count: "exact", head: true });
      capturedUsageRows = result.count ?? 0;
    } catch {
      capturedUsageRows = 0;
    }
  }
  return {
    totals: {
      themes: themes.length,
      assets: assets.length,
      analyzedAssets: new Set(analyses.map((analysis) => analysis.materialAssetId)).size,
      capturedUsageRows,
      measuredSubmissions,
    },
    topWinningAssets: [...usageStats].sort((a, b) => b.wins - a.wins || b.podiums - a.podiums).slice(0, 8),
    mostUsedAssets: [...usageStats].sort((a, b) => b.timesUsed - a.timesUsed).slice(0, 8),
    unusedAssets: assets
      .filter((asset) => !usedAssetIds.has(asset.id))
      .slice(0, 12)
      .map((asset) => ({
        id: asset.id,
        name: asset.name,
        themeIds: Array.from(themeIdsByAsset.get(asset.id) ?? []),
      })),
    bestPrompts: [...prompts]
      .sort((a, b) => (b.avgPointsPerSubmission ?? 0) - (a.avgPointsPerSubmission ?? 0))
      .slice(0, 8),
    bestMutations: [...mutations]
      .sort((a, b) => (b.avgPointsPerSubmission ?? 0) - (a.avgPointsPerSubmission ?? 0))
      .slice(0, 8),
  };
}

// The pack suggester lives in lib/intelligence/suggest-pack.ts (Living Pack Engine
// constraint solver). The legacy heuristic that used to live here was removed so
// selection logic cannot fork.

export async function getThemeHealth(themeId: string): Promise<ThemeHealth> {
  const [manifest, usage, prompts, mutations] = await Promise.all([
    getThemeManifest(themeId),
    getAssetUsageStats(),
    getPromptPerformance(themeId),
    getMutationPerformance(themeId),
  ]);
  if (!manifest) throw new Error("Theme not found.");
  const assetIds = new Set(manifest.sections.flatMap((section) => section.assets.map((entry) => entry.materialAssetId)));
  const themeUsage = usage.filter((entry) => assetIds.has(entry.materialAssetId));
  const zeroUsage = Array.from(assetIds)
    .filter((assetId) => !themeUsage.some((entry) => entry.materialAssetId === assetId))
    .map((assetId) => ({
      materialAssetId: assetId,
      timesUsed: 0,
      wins: 0,
      podiums: 0,
      winRate: 0,
      podiumRate: 0,
      averageRank: null,
    }));
  return {
    themeId,
    title: manifest.theme.title,
    assetCount: assetIds.size,
    sectionBalance: manifest.sections.map((section) => ({
      sectionName: section.name,
      sectionType: section.sectionType,
      count: section.assets.length,
    })),
    overusedAssets: [...themeUsage].sort((a, b) => b.timesUsed - a.timesUsed).slice(0, 8),
    underusedAssets: [...zeroUsage, ...themeUsage.filter((entry) => entry.timesUsed <= 1)].slice(0, 8),
    bestPerformingAssets: [...themeUsage].sort((a, b) => b.winRate - a.winRate || b.podiumRate - a.podiumRate).slice(0, 8),
    worstPerformingAssets: [...themeUsage].sort((a, b) => a.winRate - b.winRate || a.podiumRate - b.podiumRate).slice(0, 8),
    bestPrompts: [...prompts].sort((a, b) => (b.avgCompletionRate ?? 0) - (a.avgCompletionRate ?? 0)).slice(0, 5),
    weakPrompts: [...prompts].sort((a, b) => (a.avgCompletionRate ?? 0) - (b.avgCompletionRate ?? 0)).slice(0, 5),
    mutationPerformance: mutations,
  };
}

export function _intelligenceTestHelpers() {
  return { complexity, remixability, legibility };
}
