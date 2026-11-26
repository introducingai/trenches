"use client";

import { getAssetPerformanceRollups } from "@/lib/game/intelligence";
import { getThemeManifest, normalizeSectionCategory, themeManifestToKit } from "@/lib/game/material-bank";
import { normalizeAssetTaxonomy } from "@/lib/game/asset-taxonomy";
import { DEFAULT_ELO, getAssetEngineStats, getAssetPairStats, pairKey } from "./stats-store";
import type {
  AssetCategory,
  AssetEngineStats,
  AssetPairStat,
  AssetPerformanceRollup,
  BattlePackAsset,
  CreateBattleInput,
  MaterialAsset,
  ThemeManifest,
  ThemeSection,
  ThemeSectionAsset,
} from "@/lib/game/types";

/**
 * Living Pack Engine pack assembler (spec: LIVING_PACK_ENGINE.md §4).
 *
 * Constraint solver over five objectives:
 * 1. hard role coverage, 2. maximize pairwise chemistry, 3. 70/30 proven/fresh,
 * 4. prompt-seeded determinism, 5. a 1-2 asset spice quota.
 * Deterministic given (theme, prompt, seed) for a fixed stats snapshot.
 */

export type SuggestedPackOptions = {
  entryMode?: "casual" | "ranked" | "wager";
  seed?: string;
  /** Battle prompt; part of the deterministic seed. */
  prompt?: string;
  includeExploration?: boolean;
  feedbackByAsset?: Record<string, { signals?: Record<string, boolean> }>;
  pairStats?: AssetPairStat[];
  engineStats?: Map<string, AssetEngineStats>;
};

export type SuggestedBattlePack = {
  manifest: ThemeManifest;
  packAssets: BattlePackAsset[];
  kit: ReturnType<typeof themeManifestToKit>;
  explanation: {
    summary: string;
    bullets: string[];
    warnings: string[];
    avoidedOverusedAssets: number;
    includedUnderusedAssets: number;
    chemistryDensity: number;
    provenCount: number;
    freshCount: number;
    spiceAssetIds: string[];
  };
};

type RoleBucket = "backdrop" | "face" | "subject" | "caption" | "frame" | "effect" | "generic";

/** Hard coverage constraints from spec §4; generic assets may stand in for subjects. */
const ROLE_REQUIREMENTS: Array<{ bucket: RoleBucket; count: number; fallbacks: RoleBucket[]; label: string }> = [
  { bucket: "backdrop", count: 1, fallbacks: [], label: "backdrop/set" },
  { bucket: "face", count: 3, fallbacks: [], label: "reaction faces" },
  { bucket: "subject", count: 2, fallbacks: ["generic"], label: "subjects" },
  { bucket: "caption", count: 2, fallbacks: [], label: "caption grafts" },
  { bucket: "frame", count: 1, fallbacks: [], label: "frame" },
  { bucket: "effect", count: 2, fallbacks: [], label: "effects" },
];
const WILDCARD_COUNT = 1;
const MIN_PACK_SIZE = 12;
const PROVEN_TARGET = 0.7;
const FRESH_TARGET = 0.3;
const CHEMISTRY_WEIGHT = 24;

type Candidate = {
  entry: ThemeSectionAsset;
  section: ThemeSection;
  asset: MaterialAsset;
  rollup: AssetPerformanceRollup | undefined;
  category: AssetCategory;
  bucket: RoleBucket;
  score: number;
  proven: boolean;
  fresh: boolean;
  spicy: boolean;
};

/** Deterministic PRNG seeded from a string (djb2 hash into an LCG). */
function seededRandom(seed: string) {
  let value = 5381;
  for (let index = 0; index < seed.length; index += 1) {
    value = ((value * 33) ^ seed.charCodeAt(index)) >>> 0;
  }
  value = value || 1;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function roomPolicy(entryMode: SuggestedPackOptions["entryMode"]): Pick<CreateBattleInput, "isRanked" | "isWager"> {
  return {
    isRanked: entryMode === "ranked",
    isWager: entryMode === "wager",
  };
}

function assetAllowed(asset: MaterialAsset, entryMode: SuggestedPackOptions["entryMode"]) {
  if (entryMode === "wager") return false;
  if (asset.safetyStatus === "blocked" || asset.licenseStatus === "blocked" || asset.licenseStatus === "do_not_use") return false;
  if (entryMode === "ranked") return asset.allowInRanked && asset.safetyStatus === "production_safe" && asset.licenseStatus !== "archive_only";
  return asset.allowInCasual;
}

export function roleBucketOf(asset: MaterialAsset, category: AssetCategory): RoleBucket {
  const taxonomy = normalizeAssetTaxonomy(asset);
  const role = taxonomy.memeticRole;
  const composition = taxonomy.compositionRole;
  if (category === "backgrounds" || role === "background") return "backdrop";
  if (role === "reaction_face" || role === "character") return "face";
  if (role === "caption" || category === "text-snippets") return "caption";
  if (role === "interface_frame" || role === "news_frame" || composition === "frame") return "frame";
  if (role === "effect" || category === "effects") return "effect";
  if (
    composition === "subject" ||
    composition === "antagonist" ||
    (role !== null && ["crypto_symbol", "market_object", "prop", "chart", "logo", "object", "warning_label"].includes(role))
  ) {
    return "subject";
  }
  return "generic";
}

function feedbackPenalty(assetId: string, feedbackByAsset: NonNullable<SuggestedPackOptions["feedbackByAsset"]>) {
  const signals = feedbackByAsset[assetId]?.signals ?? {};
  if (signals.needsRedraw) return -60;
  if (signals.boring) return -35;
  if (signals.tooClean || signals.tooMessy) return -10;
  if (signals.useful) return 15;
  return 0;
}

function candidateScore(
  asset: MaterialAsset,
  rollup: AssetPerformanceRollup | undefined,
  stats: AssetEngineStats | undefined,
  feedbackByAsset: NonNullable<SuggestedPackOptions["feedbackByAsset"]>,
  maxUses: number,
) {
  let score = 50;
  score += feedbackPenalty(asset.id, feedbackByAsset);
  score += ((stats?.elo ?? asset.elo ?? DEFAULT_ELO) - DEFAULT_ELO) / 8;
  score += (rollup?.winsCount ?? 0) * 6;
  score += (rollup?.podiumsCount ?? 0) * 3;
  if (rollup?.avgRank) score += Math.max(0, 8 - rollup.avgRank * 2);
  const usePenalty = maxUses ? ((rollup?.timesUsed ?? 0) / maxUses) * 18 : 0;
  score -= usePenalty;
  if (stats?.pickRate !== null && stats?.pickRate !== undefined) score += (stats.pickRate - 0.5) * 12;
  if (stats?.survivalRate !== null && stats?.survivalRate !== undefined) score += (stats.survivalRate - 0.5) * 12;
  score += asset.hasTransparency ? 3 : 0;
  return score;
}

function battlesSeenOf(stats: AssetEngineStats | undefined, rollup: AssetPerformanceRollup | undefined) {
  return stats?.battlesSeen ?? rollup?.submissionsCount ?? 0;
}

/** Spice (spec §4.5): a polarizing record — podiums AND non-podium finishes. */
function isSpicy(rollup: AssetPerformanceRollup | undefined) {
  if (!rollup) return false;
  return rollup.submissionsCount >= 2 && rollup.podiumsCount > 0 && rollup.submissionsCount > rollup.podiumsCount;
}

function chemistryLookup(pairStats: AssetPairStat[]) {
  return new Map(pairStats.map((pair) => [`${pair.assetA}:${pair.assetB}`, pair.chemistryScore ?? 0]));
}

function pairChemistry(chemistry: Map<string, number>, assetA: string, assetB: string) {
  const [first, second] = pairKey(assetA, assetB);
  return chemistry.get(`${first}:${second}`) ?? 0;
}

function marginalChemistry(chemistry: Map<string, number>, candidate: Candidate, selected: Candidate[]) {
  return selected.reduce((sum, current) => sum + pairChemistry(chemistry, candidate.asset.id, current.asset.id), 0);
}

export function suggestBattlePackFromInputs(
  manifest: ThemeManifest,
  assetRollups: AssetPerformanceRollup[] = [],
  options: SuggestedPackOptions = {},
): SuggestedBattlePack {
  const entryMode = options.entryMode ?? "casual";
  if (entryMode === "wager") throw new Error("Wager mode is disabled.");
  const random = seededRandom(`${manifest.theme.id}::${options.prompt ?? ""}::${options.seed ?? "meme-surgery-pack"}`);
  const feedbackByAsset = options.feedbackByAsset ?? {};
  const engineStats = options.engineStats ?? new Map<string, AssetEngineStats>();
  const chemistry = chemistryLookup(options.pairStats ?? []);
  const rollupsByAsset = new Map(assetRollups.map((rollup) => [rollup.materialAssetId, rollup]));
  const maxUses = Math.max(1, ...assetRollups.map((rollup) => rollup.timesUsed));

  const candidates: Candidate[] = manifest.sections.flatMap((section) => {
    const category = normalizeSectionCategory(section.sectionType);
    return section.assets.flatMap((entry): Candidate[] => {
      if (!entry.enabled || !entry.asset || !assetAllowed(entry.asset, entryMode)) return [];
      const rollup = rollupsByAsset.get(entry.materialAssetId);
      const stats = engineStats.get(entry.materialAssetId);
      const battlesSeen = battlesSeenOf(stats, rollup);
      return [{
        entry,
        section,
        asset: entry.asset,
        rollup,
        category,
        bucket: roleBucketOf(entry.asset, category),
        score: candidateScore(entry.asset, rollup, stats, feedbackByAsset, maxUses),
        proven: battlesSeen >= 3,
        fresh: battlesSeen <= 1,
        spicy: isSpicy(rollup),
      }];
    });
  });

  const selected: Candidate[] = [];
  const selectedIds = new Set<string>();
  const sectionCounts = new Map<string, number>();
  const warnings: string[] = [];

  const sectionRoom = (candidate: Candidate) =>
    (sectionCounts.get(candidate.section.id) ?? 0) < candidate.section.maxAssetsPerBattle;

  const add = (candidate: Candidate) => {
    selected.push(candidate);
    selectedIds.add(candidate.asset.id);
    sectionCounts.set(candidate.section.id, (sectionCounts.get(candidate.section.id) ?? 0) + 1);
  };

  /** Chemistry-aware greedy pick with 70/30 steering and seeded jitter. */
  const pickBest = (pool: Candidate[], bonus: (candidate: Candidate) => number = () => 0) => {
    const eligible = pool.filter((candidate) => !selectedIds.has(candidate.asset.id) && sectionRoom(candidate));
    if (!eligible.length) return null;
    const provenSelected = selected.filter((candidate) => candidate.proven).length;
    const provenShare = selected.length ? provenSelected / selected.length : 0;
    const freshShare = selected.length ? selected.filter((candidate) => candidate.fresh).length / selected.length : 0;
    let best: Candidate | null = null;
    let bestWeight = -Infinity;
    eligible.forEach((candidate) => {
      let weight = candidate.score
        + CHEMISTRY_WEIGHT * marginalChemistry(chemistry, candidate, selected)
        + bonus(candidate)
        + random() * 6;
      if (freshShare < FRESH_TARGET && candidate.fresh) weight += 10;
      if (provenShare < PROVEN_TARGET && candidate.proven) weight += 10;
      if (weight > bestWeight) {
        bestWeight = weight;
        best = candidate;
      }
    });
    return best;
  };

  // 1. Section minimums are hard constraints from the theme itself.
  manifest.sections.forEach((section) => {
    const minimum = Math.max(section.minAssetsPerBattle, section.required ? 1 : 0);
    const pool = candidates.filter((candidate) => candidate.section.id === section.id);
    if (!pool.length) {
      if (minimum > 0) warnings.push(`${section.name} is required but has no eligible assets.`);
      return;
    }
    while ((sectionCounts.get(section.id) ?? 0) < Math.min(minimum, pool.length)) {
      const pick = pickBest(pool);
      if (!pick) break;
      add(pick);
    }
  });

  // 2. Hard role coverage.
  const bucketCount = (bucket: RoleBucket) => selected.filter((candidate) => candidate.bucket === bucket).length;
  ROLE_REQUIREMENTS.forEach((requirement) => {
    let guard = 0;
    while (bucketCount(requirement.bucket) < requirement.count && guard < 24) {
      guard += 1;
      const buckets = [requirement.bucket, ...requirement.fallbacks];
      const pool = candidates.filter((candidate) => buckets.includes(candidate.bucket));
      const pick = pickBest(pool);
      if (!pick) {
        warnings.push(`Theme cannot cover ${requirement.count} ${requirement.label}; ${bucketCount(requirement.bucket)} available.`);
        break;
      }
      add(pick);
    }
  });

  // 3. Wildcard: one deliberately loose slot, favoring fresh material.
  for (let index = 0; index < WILDCARD_COUNT; index += 1) {
    const pick = pickBest(candidates, (candidate) => (candidate.fresh ? 12 : 0) + random() * 14);
    if (pick) add(pick);
  }

  // 4. Spice quota: 1-2 polarizing assets force creative risk.
  const spiceSelected = () => selected.filter((candidate) => candidate.spicy);
  if (!spiceSelected().length) {
    const pick = pickBest(candidates.filter((candidate) => candidate.spicy));
    if (pick) add(pick);
  }
  while (spiceSelected().length > 2) {
    const extras = spiceSelected();
    const demoted = extras[extras.length - 1];
    const replacement = pickBest(
      candidates.filter((candidate) => candidate.bucket === demoted.bucket && !candidate.spicy),
    );
    if (!replacement) break;
    selected.splice(selected.indexOf(demoted), 1);
    selectedIds.delete(demoted.asset.id);
    sectionCounts.set(demoted.section.id, (sectionCounts.get(demoted.section.id) ?? 1) - 1);
    add(replacement);
  }

  // 5. Top up to a playable pack size with the best remaining chemistry.
  let guard = 0;
  while (selected.length < MIN_PACK_SIZE && guard < 24) {
    guard += 1;
    const pick = pickBest(candidates);
    if (!pick) break;
    add(pick);
  }

  const chemistryDensity = Math.round(
    selected.reduce((sum, candidate, index) =>
      sum + selected.slice(index + 1).reduce(
        (pairSum, other) => pairSum + pairChemistry(chemistry, candidate.asset.id, other.asset.id),
        0,
      ), 0) * 1000,
  ) / 1000;
  const provenCount = selected.filter((candidate) => candidate.proven).length;
  const freshCount = selected.filter((candidate) => candidate.fresh).length;
  const spiceAssetIds = selected.filter((candidate) => candidate.spicy).map((candidate) => candidate.asset.id);
  const overusedAvoided = candidates.filter((candidate) =>
    !selectedIds.has(candidate.asset.id) && (candidate.rollup?.timesUsed ?? 0) >= Math.max(4, maxUses * 0.7),
  ).length;
  const includedUnderused = selected.filter((candidate) => (candidate.rollup?.timesUsed ?? 0) <= 1).length;

  if (!selected.some((candidate) => candidate.bucket === "backdrop")) {
    warnings.push("Theme lacks an eligible backdrop in this suggested pack.");
  }

  const packAssets: BattlePackAsset[] = selected.map((candidate, index) => ({
    id: crypto.randomUUID(),
    battlePackId: "suggested-intelligence-pack",
    materialAssetId: candidate.entry.materialAssetId,
    themeSectionId: candidate.section.id,
    sectionName: candidate.section.name,
    sortOrder: index,
    asset: candidate.asset,
  }));

  const bullets = [
    `Role coverage: ${ROLE_REQUIREMENTS.map((requirement) => `${bucketCount(requirement.bucket)} ${requirement.label}`).join(", ")}.`,
    `Chemistry density ${chemistryDensity} across ${packAssets.length} assets.`,
    `Mix: ${provenCount} proven / ${freshCount} fresh (target ${Math.round(PROVEN_TARGET * 100)}/${Math.round(FRESH_TARGET * 100)}), ${spiceAssetIds.length} spice.`,
    `Avoided ${overusedAvoided} overused assets from recent battles.`,
  ];
  warnings.forEach((warning) => bullets.push(warning));

  return {
    manifest,
    packAssets,
    kit: themeManifestToKit(manifest, packAssets),
    explanation: {
      summary: `Suggested ${packAssets.length} assets for ${manifest.theme.title}.`,
      bullets,
      warnings,
      avoidedOverusedAssets: overusedAvoided,
      includedUnderusedAssets: includedUnderused,
      chemistryDensity,
      provenCount,
      freshCount,
      spiceAssetIds,
    },
  };
}

function readFeedback() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem("meme-surgery-kit-lab-feedback-v1") ?? "{}") as SuggestedPackOptions["feedbackByAsset"];
  } catch {
    return {};
  }
}

export async function suggestBattlePack(themeId: string, options: SuggestedPackOptions = {}) {
  const manifest = await getThemeManifest(themeId);
  if (!manifest) throw new Error("Theme not found.");
  const [assetRollups, engineStats, pairStats] = await Promise.all([
    getAssetPerformanceRollups(themeId).catch(() => []),
    getAssetEngineStats().catch(() => new Map<string, AssetEngineStats>()),
    getAssetPairStats().catch(() => []),
  ]);
  return suggestBattlePackFromInputs(manifest, assetRollups, {
    ...options,
    engineStats: options.engineStats ?? engineStats,
    pairStats: options.pairStats ?? pairStats,
    feedbackByAsset: options.feedbackByAsset ?? readFeedback(),
  });
}

export function _suggestPackPolicyForTests() {
  return { assetAllowed, roomPolicy, roleBucketOf, isSpicy };
}
