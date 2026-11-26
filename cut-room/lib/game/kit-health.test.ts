import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeThemeHealthFromInputs } from "@/lib/intelligence/kit-health";
import { suggestBattlePackFromInputs } from "@/lib/intelligence/suggest-pack";
import type { AssetPerformanceRollup, MaterialAsset, ThemeManifest } from "./types";

function material(id: string, tags: string[], patch: Partial<MaterialAsset> = {}): MaterialAsset {
  return {
    id,
    name: id.replaceAll("-", " "),
    description: null,
    fileUrl: `/material/${id}.svg`,
    storagePath: null,
    thumbnailUrl: `/material/${id}.svg`,
    fileType: "image/svg+xml",
    width: 256,
    height: 256,
    hasTransparency: true,
    dominantFormat: "svg",
    tags,
    licenseStatus: "original",
    safetyStatus: "production_safe",
    allowInCasual: true,
    allowInRanked: true,
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole: null,
    memeticSubrole: null,
    emotionalEnergy: [],
    culturalDomains: [],
    compositionRole: null,
    recognitionLevel: "unknown",
    remixabilityScore: null,
    legibilityScore: null,
    humorPotentialScore: null,
    gameplayStatus: "untested",
    curatorNotes: null,
    uploadedBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

function rollup(materialAssetId: string, patch: Partial<AssetPerformanceRollup> = {}): AssetPerformanceRollup {
  return {
    id: `rollup-${materialAssetId}`,
    materialAssetId,
    themeId: "theme-health",
    timesUsed: 0,
    submissionsCount: 0,
    winsCount: 0,
    podiumsCount: 0,
    avgRank: null,
    avgPoints: null,
    lastUsedAt: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

function manifest(): ThemeManifest {
  const section = (
    id: string,
    name: string,
    sectionType: string,
    minAssetsPerBattle: number,
    maxAssetsPerBattle: number,
    assets: MaterialAsset[],
    required = false,
  ) => ({
    id,
    themeId: "theme-health",
    name,
    slug: id,
    description: null,
    sectionType,
    minAssetsPerBattle,
    maxAssetsPerBattle,
    required,
    sortOrder: 0,
    assets: assets.map((asset, index) => ({
      id: `${id}-${asset.id}`,
      themeSectionId: id,
      materialAssetId: asset.id,
      weight: 1,
      enabled: true,
      notes: null,
      asset,
      sortOrder: index,
    })),
  });
  return {
    theme: {
      id: "theme-health",
      title: "Health Test Theme",
      slug: "health-test-theme",
      description: null,
      culturalContext: null,
      status: "published",
      promptBank: ["Make the chart the villain."],
      mutationRules: ["Add a warning label."],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    sections: [
      section("backdrops", "Backdrops", "backgrounds", 1, 1, [material("backdrop-1", ["dark"])], true),
      section("faces", "Faces", "meme_faces", 2, 5, [
        material("face-good", ["face", "reaction"]),
        material("face-unused", ["face", "new"]),
        material("face-boring", ["face", "flat"]),
      ]),
      section("captions", "Captions", "caption_grafts", 2, 4, [
        material("caption-good", ["caption", "warning"]),
        material("caption-unused", ["caption", "new"]),
      ]),
      section("objects", "Objects", "chain_symbols", 3, 6, [
        material("coin-good", ["coin"]),
        material("chart-good", ["chart"]),
        material("blocked-coin", ["coin"], { safetyStatus: "blocked", allowInRanked: false }),
        material("review-coin", ["coin"], { safetyStatus: "review_required", allowInRanked: false }),
      ]),
      section("effects", "Effects", "effects", 1, 3, [material("effect-good", ["glow"])]),
    ],
  };
}

describe("kit health dashboard heuristics", () => {
  it("calculates utilization, section warnings, and recommendations", () => {
    const health = computeThemeHealthFromInputs({
      manifest: manifest(),
      assetRollups: [
        rollup("face-good", { timesUsed: 9, submissionsCount: 5, winsCount: 2, podiumsCount: 4, avgRank: 1.8, avgPoints: 5 }),
        rollup("face-boring", { timesUsed: 3, submissionsCount: 3, avgRank: 5, avgPoints: 0.3 }),
        rollup("caption-good", { timesUsed: 4, submissionsCount: 4, podiumsCount: 2, avgRank: 2.4, avgPoints: 3 }),
      ],
      promptRollups: [{
        id: "prompt-1",
        themeId: "theme-health",
        prompt: "Make the chart the villain.",
        battlesCount: 2,
        submissionsCount: 8,
        avgCompletionRate: 0.9,
        avgVoteSpread: 5,
        avgPointsPerSubmission: 3.2,
        updatedAt: "2026-01-01T00:00:00.000Z",
      }],
      mutationRollups: [],
      feedbackByAsset: {
        "face-boring": { signals: { boring: true } },
      },
    });
    assert.equal(health.totalAssets, 11);
    assert.ok(health.assetUtilization.unusedAssets > 0);
    assert.ok(health.sectionBalance.score > 0);
    assert.equal(health.topAssets[0].asset.id, "face-good");
    assert.ok(health.recommendations.some((entry) => entry.action === "remove asset"));
  });
});

describe("heuristic battle pack recommender", () => {
  it("respects ranked safety filters and section limits", () => {
    const suggestion = suggestBattlePackFromInputs(
      manifest(),
      [
        rollup("face-good", { timesUsed: 10, submissionsCount: 5, winsCount: 2, podiumsCount: 3, avgPoints: 4 }),
        rollup("coin-good", { timesUsed: 1, submissionsCount: 1, avgPoints: 2 }),
      ],
      {
        entryMode: "ranked",
        seed: "test-seed",
        feedbackByAsset: {
          "face-boring": { signals: { needsRedraw: true } },
        },
      },
    );
    const ids = suggestion.packAssets.map((asset) => asset.materialAssetId);
    assert.ok(ids.includes("backdrop-1"));
    assert.ok(!ids.includes("blocked-coin"));
    assert.ok(!ids.includes("review-coin"));
    assert.ok(suggestion.packAssets.filter((asset) => asset.sectionName === "Backdrops").length <= 1);
    assert.ok(suggestion.packAssets.filter((asset) => asset.sectionName === "Faces").length <= 5);
    assert.ok(suggestion.explanation.bullets.some((bullet) => bullet.includes("Avoided")));
  });
});
