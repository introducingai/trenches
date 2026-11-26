import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { suggestBattlePackFromInputs, _suggestPackPolicyForTests } from "./suggest-pack";
import type {
  AssetPairStat,
  AssetPerformanceRollup,
  MaterialAsset,
  MemeticRole,
  ThemeManifest,
} from "@/lib/game/types";

function material(id: string, memeticRole: MemeticRole, patch: Partial<MaterialAsset> = {}): MaterialAsset {
  return {
    id,
    name: id,
    description: null,
    fileUrl: `/assets/${id}.png`,
    storagePath: null,
    thumbnailUrl: null,
    fileType: "image/png",
    width: 400,
    height: 400,
    hasTransparency: true,
    dominantFormat: null,
    tags: [id],
    licenseStatus: "original",
    safetyStatus: "production_safe",
    allowInCasual: true,
    allowInRanked: true,
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole,
    memeticSubrole: null,
    emotionalEnergy: [],
    culturalDomains: [],
    compositionRole: null,
    recognitionLevel: "generic",
    remixabilityScore: 3,
    legibilityScore: 3,
    humorPotentialScore: 3,
    gameplayStatus: "untested",
    curatorNotes: null,
    uploadedBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

function section(
  id: string,
  name: string,
  sectionType: string,
  assets: MaterialAsset[],
  patch: Partial<ThemeManifest["sections"][number]> = {},
) {
  return {
    id,
    themeId: "theme-solver",
    name,
    slug: id,
    description: null,
    sectionType,
    minAssetsPerBattle: 0,
    maxAssetsPerBattle: 12,
    required: false,
    sortOrder: 0,
    assets: assets.map((asset, index) => ({
      id: `${id}-${asset.id}-${index}`,
      themeSectionId: id,
      materialAssetId: asset.id,
      weight: 1,
      enabled: true,
      notes: null,
      asset,
    })),
    ...patch,
  };
}

function solverManifest(): ThemeManifest {
  return {
    theme: {
      id: "theme-solver",
      title: "Solver Theme",
      slug: "solver-theme",
      description: null,
      culturalContext: null,
      status: "published",
      promptBank: [],
      mutationRules: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    sections: [
      section("backdrops", "Backdrops", "backgrounds", [
        material("backdrop-1", "background"),
        material("backdrop-2", "background"),
      ], { minAssetsPerBattle: 1, maxAssetsPerBattle: 1, required: true }),
      section("faces", "Faces", "face-organs", [
        material("face-1", "reaction_face"),
        material("face-2", "reaction_face"),
        material("face-3", "reaction_face"),
        material("face-4", "character"),
      ]),
      section("subjects", "Subjects", "crypto-objects", [
        material("coin-1", "crypto_symbol"),
        material("prop-1", "prop"),
        material("prop-2", "market_object"),
      ]),
      section("captions", "Captions", "text-snippets", [
        material("caption-1", "caption"),
        material("caption-2", "caption"),
        material("caption-3", "caption"),
      ]),
      section("frames", "Frames", "ui-elements", [
        material("frame-1", "interface_frame"),
        material("frame-2", "news_frame"),
      ]),
      section("effects", "Effects", "effects", [
        material("effect-1", "effect"),
        material("effect-2", "effect"),
        material("effect-3", "effect"),
      ]),
    ],
  };
}

function rollup(materialAssetId: string, patch: Partial<AssetPerformanceRollup> = {}): AssetPerformanceRollup {
  return {
    id: `rollup-${materialAssetId}`,
    materialAssetId,
    themeId: "theme-solver",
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

function pair(assetA: string, assetB: string, chemistryScore: number): AssetPairStat {
  const [first, second] = assetA < assetB ? [assetA, assetB] : [assetB, assetA];
  return {
    assetA: first,
    assetB: second,
    coOccurrences: 5,
    weightedWins: 10,
    weightedLosses: 2,
    chemistryScore,
    lastSeen: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
  };
}

describe("living pack engine constraint solver", () => {
  it("is deterministic for the same (theme, prompt, seed)", () => {
    const pick = () => suggestBattlePackFromInputs(solverManifest(), [], {
      prompt: "family dinner during drawdown",
      seed: "seed-1",
    }).packAssets.map((asset) => asset.materialAssetId);
    assert.deepEqual(pick(), pick());
  });

  it("changes selection when the prompt changes", () => {
    const withPrompt = (prompt: string) => suggestBattlePackFromInputs(solverManifest(), [], { prompt, seed: "seed-1" })
      .packAssets.map((asset) => asset.materialAssetId).join(",");
    // Ordering within the pack is seeded by (theme, prompt, seed); at minimum the
    // draw order must differ so packs are not identical across prompts.
    assert.notEqual(withPrompt("family dinner during drawdown"), withPrompt("printer refuses the merge"));
  });

  it("covers all hard role slots when the theme can", () => {
    const suggestion = suggestBattlePackFromInputs(solverManifest(), [], { seed: "seed-2" });
    const { roleBucketOf } = _suggestPackPolicyForTests();
    const buckets = suggestion.packAssets.map((packAsset) =>
      roleBucketOf(packAsset.asset!, "ui-elements"),
    );
    const count = (bucket: string) => buckets.filter((entry) => entry === bucket).length;
    assert.ok(count("backdrop") >= 1, "needs a backdrop");
    assert.ok(count("face") >= 3, "needs three faces");
    assert.ok(count("subject") >= 2, "needs two subjects");
    assert.ok(count("caption") >= 2, "needs two captions");
    assert.ok(count("frame") >= 1, "needs a frame");
    assert.ok(count("effect") >= 2, "needs two effects");
    assert.equal(suggestion.explanation.warnings.filter((warning) => warning.includes("cannot cover")).length, 0);
  });

  it("warns instead of failing when a role slot is unsatisfiable", () => {
    const manifest = solverManifest();
    manifest.sections = manifest.sections.filter((entry) => entry.slug !== "frames");
    const suggestion = suggestBattlePackFromInputs(manifest, [], { seed: "seed-3" });
    assert.ok(suggestion.explanation.warnings.some((warning) => warning.includes("frame")));
  });

  it("prefers high-chemistry partners", () => {
    const pairStats = [
      pair("face-1", "coin-1", 0.4),
      pair("face-1", "caption-1", 0.35),
    ];
    const suggestion = suggestBattlePackFromInputs(solverManifest(), [], {
      seed: "seed-4",
      pairStats,
    });
    const ids = suggestion.packAssets.map((asset) => asset.materialAssetId);
    assert.ok(ids.includes("face-1"));
    assert.ok(ids.includes("coin-1"));
    assert.ok(suggestion.explanation.chemistryDensity > 0);
  });

  it("keeps the spice quota between one and two when polarizing assets exist", () => {
    const rollups = [
      rollup("face-1", { submissionsCount: 6, podiumsCount: 2, timesUsed: 6 }),
      rollup("coin-1", { submissionsCount: 5, podiumsCount: 1, timesUsed: 5 }),
      rollup("effect-1", { submissionsCount: 4, podiumsCount: 2, timesUsed: 4 }),
    ];
    const suggestion = suggestBattlePackFromInputs(solverManifest(), rollups, { seed: "seed-5" });
    assert.ok(suggestion.explanation.spiceAssetIds.length >= 1);
    assert.ok(suggestion.explanation.spiceAssetIds.length <= 2);
  });

  it("reports the proven/fresh mix in the explanation", () => {
    const suggestion = suggestBattlePackFromInputs(solverManifest(), [], { seed: "seed-6" });
    assert.equal(suggestion.explanation.provenCount + suggestion.explanation.freshCount <= suggestion.packAssets.length, true);
    assert.ok(suggestion.explanation.bullets.some((bullet) => bullet.includes("Mix:")));
    assert.ok(suggestion.explanation.bullets.some((bullet) => bullet.includes("Avoided")));
  });
});
