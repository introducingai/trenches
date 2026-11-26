"use client";

import {
  getAssetPerformanceRollups,
  getMutationPerformanceRollups,
  getPromptPerformanceRollups,
} from "@/lib/game/intelligence";
import { getThemeManifest, normalizeSectionCategory } from "@/lib/game/material-bank";
import type {
  AssetCategory,
  AssetPerformanceRollup,
  KitAsset,
  MaterialAsset,
  MutationPerformanceRollup,
  PromptPerformanceRollup,
  ThemeManifest,
} from "@/lib/game/types";

export type HealthAsset = {
  asset: MaterialAsset;
  sectionName: string;
  sectionType: string;
  timesUsed: number;
  wins: number;
  podiums: number;
  avgRank: number | null;
  avgPoints: number | null;
  score: number;
};

export type SectionHealth = {
  sectionId: string;
  sectionName: string;
  sectionType: string;
  category: AssetCategory;
  assetCount: number;
  minAssetsPerBattle: number;
  maxAssetsPerBattle: number;
  required: boolean;
  score: number;
  warning: string | null;
};

export type ThemeHealthReport = {
  themeId: string;
  title: string;
  totalAssets: number;
  assetsBySection: SectionHealth[];
  sectionBalance: {
    score: number;
    warnings: string[];
  };
  assetUtilization: {
    usedAssets: number;
    unusedAssets: number;
    utilizationRate: number;
    averageUses: number;
    repetitionRisk: number;
    memeticVarietyScore: number;
  };
  topAssets: HealthAsset[];
  weakAssets: HealthAsset[];
  unusedAssets: HealthAsset[];
  overusedAssets: HealthAsset[];
  bestPrompts: PromptPerformanceRollup[];
  weakPrompts: PromptPerformanceRollup[];
  bestMutations: MutationPerformanceRollup[];
  weakMutations: MutationPerformanceRollup[];
  recommendations: Array<{
    severity: "info" | "warning" | "critical";
    action: string;
    detail: string;
    targetId?: string;
  }>;
};

type FeedbackSignals = {
  useful?: boolean;
  boring?: boolean;
  needsRedraw?: boolean;
  tooClean?: boolean;
  tooMessy?: boolean;
};

export type KitHealthInputs = {
  manifest: ThemeManifest;
  assetRollups?: AssetPerformanceRollup[];
  promptRollups?: PromptPerformanceRollup[];
  mutationRollups?: MutationPerformanceRollup[];
  feedbackByAsset?: Record<string, { signals?: FeedbackSignals }>;
};

function percentScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function assetScore(asset: MaterialAsset, rollup: AssetPerformanceRollup | undefined, feedback?: { signals?: FeedbackSignals }) {
  const signals = feedback?.signals ?? {};
  let score = 50;
  score += (rollup?.winsCount ?? 0) * 16;
  score += (rollup?.podiumsCount ?? 0) * 7;
  score += (rollup?.avgPoints ?? 0) * 4;
  if (rollup?.avgRank) score += Math.max(0, 18 - rollup.avgRank * 4);
  if (signals.useful) score += 10;
  if (signals.boring) score -= 25;
  if (signals.needsRedraw) score -= 35;
  if (signals.tooClean || signals.tooMessy) score -= 8;
  if (asset.safetyStatus !== "production_safe") score -= 8;
  return percentScore(score);
}

function rollupMap(rollups: AssetPerformanceRollup[]) {
  return new Map(rollups.map((rollup) => [rollup.materialAssetId, rollup]));
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function sectionWarning(section: SectionHealth) {
  if (section.required && section.assetCount === 0) return "Required section is empty.";
  if (section.category === "face-organs" && section.assetCount < 3) return "Add more face/reaction assets.";
  if (section.category === "text-snippets" && section.assetCount < 3) return "Add more caption grafts.";
  if (section.category === "effects" && section.assetCount < 2) return "Theme lacks enough effects.";
  if (section.assetCount > section.maxAssetsPerBattle * 3 && section.maxAssetsPerBattle > 0) return "Consider splitting this section.";
  return null;
}

export function computeThemeHealthFromInputs(input: KitHealthInputs): ThemeHealthReport {
  const { manifest, assetRollups = [], promptRollups = [], mutationRollups = [], feedbackByAsset = {} } = input;
  const rollupsByAsset = rollupMap(assetRollups);
  const assetsBySection = manifest.sections.map((section) => {
    const category = normalizeSectionCategory(section.sectionType);
    const sectionHealth: SectionHealth = {
      sectionId: section.id,
      sectionName: section.name,
      sectionType: section.sectionType,
      category,
      assetCount: section.assets.filter((entry) => entry.enabled && entry.asset).length,
      minAssetsPerBattle: section.minAssetsPerBattle,
      maxAssetsPerBattle: section.maxAssetsPerBattle,
      required: section.required,
      score: 100,
      warning: null,
    };
    const target = category === "backgrounds" ? 1 : category === "effects" ? 3 : 5;
    const fullness = sectionHealth.assetCount >= target ? 100 : (sectionHealth.assetCount / target) * 100;
    sectionHealth.score = percentScore(fullness - (sectionHealth.assetCount > section.maxAssetsPerBattle * 4 ? 20 : 0));
    sectionHealth.warning = sectionWarning(sectionHealth);
    return sectionHealth;
  });
  const allAssets: HealthAsset[] = manifest.sections.flatMap((section) =>
    section.assets.flatMap((entry) => {
      if (!entry.enabled || !entry.asset) return [];
      const rollup = rollupsByAsset.get(entry.materialAssetId);
      return [{
        asset: entry.asset,
        sectionName: section.name,
        sectionType: section.sectionType,
        timesUsed: rollup?.timesUsed ?? 0,
        wins: rollup?.winsCount ?? 0,
        podiums: rollup?.podiumsCount ?? 0,
        avgRank: rollup?.avgRank ?? null,
        avgPoints: rollup?.avgPoints ?? null,
        score: assetScore(entry.asset, rollup, feedbackByAsset[entry.materialAssetId]),
      }];
    }),
  );
  const totalAssets = allAssets.length;
  const usedAssets = allAssets.filter((entry) => entry.timesUsed > 0).length;
  const unusedAssets = allAssets.filter((entry) => entry.timesUsed === 0);
  const useCounts = allAssets.map((entry) => entry.timesUsed);
  const maxUses = Math.max(0, ...useCounts);
  const avgUses = average(useCounts);
  const repetitionRisk = totalAssets ? percentScore((maxUses / Math.max(1, useCounts.reduce((sum, value) => sum + value, 0))) * 100) : 0;
  const sectionBalanceScore = percentScore(average(assetsBySection.map((section) => section.score)));
  const utilizationRate = totalAssets ? usedAssets / totalAssets : 0;
  const tagCounts = new Map<string, number>();
  allAssets.forEach(({ asset }) => asset.tags.forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)));
  const largestTagCluster = Math.max(0, ...Array.from(tagCounts.values()));
  const tagDiversityPenalty = totalAssets ? (largestTagCluster / totalAssets) * 35 : 0;
  const memeticVarietyScore = percentScore(sectionBalanceScore * 0.45 + utilizationRate * 45 - repetitionRisk * 0.25 - tagDiversityPenalty + 25);
  const highPerformance = (entry: HealthAsset) => entry.wins > 0 || entry.podiums > 1 || entry.score >= 75;
  const lowPerformance = (entry: HealthAsset) => entry.timesUsed > 0 && entry.score <= 45;
  const sortPrompt = (left: PromptPerformanceRollup, right: PromptPerformanceRollup) =>
    (right.avgCompletionRate ?? 0) - (left.avgCompletionRate ?? 0) ||
    (right.avgPointsPerSubmission ?? 0) - (left.avgPointsPerSubmission ?? 0);
  const sortMutation = (left: MutationPerformanceRollup, right: MutationPerformanceRollup) =>
    (right.avgCompletionRate ?? 0) - (left.avgCompletionRate ?? 0) ||
    (right.avgPointsPerSubmission ?? 0) - (left.avgPointsPerSubmission ?? 0);
  const overusedThreshold = Math.max(4, avgUses * 2);
  const recommendations: ThemeHealthReport["recommendations"] = [];
  assetsBySection.forEach((section) => {
    if (!section.warning) return;
    recommendations.push({
      severity: section.score < 35 ? "critical" : "warning",
      action: section.warning.includes("face") ? "add more faces" : section.warning.includes("caption") ? "add more captions" : section.warning.includes("split") ? "split section" : "rebalance section",
      detail: `${section.sectionName}: ${section.warning}`,
      targetId: section.sectionId,
    });
  });
  allAssets.filter(lowPerformance).slice(0, 4).forEach((entry) => {
    recommendations.push({
      severity: "warning",
      action: feedbackByAsset[entry.asset.id]?.signals?.needsRedraw ? "redraw asset" : "review asset",
      detail: `${entry.asset.name} is underperforming after ${entry.timesUsed} uses.`,
      targetId: entry.asset.id,
    });
  });
  allAssets.filter((entry) => feedbackByAsset[entry.asset.id]?.signals?.boring).slice(0, 3).forEach((entry) => {
    recommendations.push({
      severity: "info",
      action: "remove asset",
      detail: `${entry.asset.name} is marked boring in lab feedback.`,
      targetId: entry.asset.id,
    });
  });
  if (promptRollups.length && promptRollups.some((prompt) => (prompt.avgCompletionRate ?? 1) < 0.5)) {
    recommendations.push({
      severity: "warning",
      action: "improve prompt bank",
      detail: "Some prompts show weak completion or low points per submission.",
    });
  }
  return {
    themeId: manifest.theme.id,
    title: manifest.theme.title,
    totalAssets,
    assetsBySection,
    sectionBalance: {
      score: sectionBalanceScore,
      warnings: assetsBySection.flatMap((section) => section.warning ? [`${section.sectionName}: ${section.warning}`] : []),
    },
    assetUtilization: {
      usedAssets,
      unusedAssets: unusedAssets.length,
      utilizationRate,
      averageUses: Math.round(avgUses * 10) / 10,
      repetitionRisk,
      memeticVarietyScore,
    },
    topAssets: allAssets.filter(highPerformance).sort((left, right) => right.score - left.score).slice(0, 10),
    weakAssets: allAssets.filter(lowPerformance).sort((left, right) => left.score - right.score).slice(0, 10),
    unusedAssets: unusedAssets.slice(0, 20),
    overusedAssets: allAssets.filter((entry) => entry.timesUsed >= overusedThreshold).sort((left, right) => right.timesUsed - left.timesUsed).slice(0, 10),
    bestPrompts: [...promptRollups].sort(sortPrompt).slice(0, 8),
    weakPrompts: [...promptRollups].sort((left, right) => sortPrompt(right, left)).slice(0, 8),
    bestMutations: [...mutationRollups].sort(sortMutation).slice(0, 8),
    weakMutations: [...mutationRollups].sort((left, right) => sortMutation(right, left)).slice(0, 8),
    recommendations,
  };
}

function readFeedback() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem("meme-surgery-kit-lab-feedback-v1") ?? "{}") as Record<string, { signals?: FeedbackSignals }>;
  } catch {
    return {};
  }
}

export async function computeThemeHealth(themeId: string) {
  const manifest = await getThemeManifest(themeId);
  if (!manifest) throw new Error("Theme not found.");
  const [assetRollups, promptRollups, mutationRollups] = await Promise.all([
    getAssetPerformanceRollups(themeId).catch(() => []),
    getPromptPerformanceRollups(themeId).catch(() => []),
    getMutationPerformanceRollups(themeId).catch(() => []),
  ]);
  return computeThemeHealthFromInputs({
    manifest,
    assetRollups,
    promptRollups,
    mutationRollups,
    feedbackByAsset: readFeedback(),
  });
}

export function kitAssetFromHealthAsset(entry: HealthAsset): Pick<KitAsset, "id" | "name" | "assetUrl" | "category" | "tags"> {
  return {
    id: entry.asset.id,
    name: entry.asset.name,
    assetUrl: entry.asset.fileUrl,
    category: normalizeSectionCategory(entry.sectionType),
    tags: entry.asset.tags,
  };
}
