import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  _intelligenceTestHelpers,
  assembleEngineBattles,
  buildPickedUsageRows,
  buildSubmissionMetrics,
  calculateIntelligenceRollups,
  parseCanvasAssetUsage,
} from "./intelligence";
import { runIntelligenceSafely } from "./service";
import { _suggestPackPolicyForTests } from "@/lib/intelligence/suggest-pack";
import type { CanvasScene, MaterialAsset, SubmissionMetrics } from "./types";

function asset(patch: Partial<MaterialAsset> = {}): MaterialAsset {
  return {
    id: "asset-1",
    name: "Transparent Caption Face",
    description: null,
    fileUrl: "/asset.png",
    storagePath: null,
    thumbnailUrl: null,
    fileType: "image/png",
    width: 512,
    height: 512,
    hasTransparency: true,
    dominantFormat: "caption_grafts",
    tags: ["caption", "face", "useful"],
    licenseStatus: "original",
    safetyStatus: "production_safe",
    allowInCasual: true,
    allowInRanked: false,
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

describe("meme intelligence heuristics", () => {
  it("scores transparent tagged assets as remixable", () => {
    const helpers = _intelligenceTestHelpers();
    const material = asset();
    const complexity = helpers.complexity(material);
    const remixability = helpers.remixability(material, complexity);
    const legibility = helpers.legibility(material, complexity);
    assert.ok(complexity > 0);
    assert.ok(remixability > 60);
    assert.ok(legibility > 30);
  });

  it("blocks unusable assets from suggested pack scoring", () => {
    const { assetAllowed } = _suggestPackPolicyForTests();
    assert.equal(assetAllowed(asset({ safetyStatus: "blocked" }), "casual"), false);
    assert.equal(assetAllowed(asset({ licenseStatus: "do_not_use" }), "casual"), false);
    assert.equal(assetAllowed(asset(), "ranked"), false, "non-ranked-cleared assets stay out of ranked packs");
    assert.equal(assetAllowed(asset(), "casual"), true);
  });
});

describe("meme intelligence data capture", () => {
  const context = {
    submissionId: "submission-1",
    battleId: "battle-1",
    userId: "user-1",
    themeId: "theme-1",
    battlePackId: "pack-1",
    prompt: "Make the chart complain.",
    mutationRule: "Add a warning label.",
    endsAt: "2026-01-01T00:01:00.000Z",
    submittedAt: "2026-01-01T00:00:40.000Z",
    sectionByAsset: new Map([
      ["asset-face", "Face Organs"],
      ["asset-effect", "Contaminants"],
    ]),
  };

  it("parses canvas material layers with transforms and filters", () => {
    const scene: CanvasScene = {
      version: 1,
      width: 1080,
      height: 1080,
      background: "#120507",
      nodes: [
        { id: "text-1", type: "text", text: "OUCH", x: 10, y: 20, fill: "#fff", fontSize: 32, rotation: 0 },
        {
          id: "asset-1",
          type: "asset",
          materialAssetId: "asset-face",
          assetUrl: "/face.svg",
          name: "Face",
          category: "face-organs",
          x: 100,
          y: 150,
          width: 220,
          height: 180,
          rotation: 15,
          opacity: 0.75,
          scaleX: -1,
          scaleY: 1.2,
          inverted: true,
          grayscale: false,
        },
      ],
    };
    const usage = parseCanvasAssetUsage(scene, context);
    assert.equal(usage.length, 1);
    assert.equal(usage[0].materialAssetId, "asset-face");
    assert.equal(usage[0].sectionName, "Face Organs");
    assert.equal(usage[0].layerIndex, 1);
    assert.equal(usage[0].flipX, true);
    assert.equal(usage[0].filters.inverted, true);

    const metrics = buildSubmissionMetrics(scene, context);
    assert.equal(metrics.totalAssetsUsed, 1);
    assert.equal(metrics.textLayersCount, 1);
    assert.equal(metrics.imageLayersCount, 1);
    assert.equal(metrics.uniqueSectionsUsed, 1);
    assert.equal(metrics.submittedSecondsBeforeDeadline, 20);
  });

  it("calculates idempotent asset and prompt rollups from captured rows", () => {
    const metrics: SubmissionMetrics[] = [
      {
        id: "metrics-1",
        submissionId: "submission-1",
        battleId: "battle-1",
        userId: "user-1",
        themeId: "theme-1",
        battlePackId: "pack-1",
        prompt: "Make the chart complain.",
        mutationRule: "Add a warning label.",
        totalAssetsUsed: 2,
        uniqueSectionsUsed: 2,
        textLayersCount: 1,
        imageLayersCount: 2,
        effectsCount: 1,
        submittedSecondsBeforeDeadline: 20,
        finalRank: 1,
        totalPoints: 7,
        goldVotes: 2,
        silverVotes: 0,
        bronzeVotes: 1,
        createdAt: "2026-01-01T00:00:40.000Z",
        updatedAt: "2026-01-01T00:02:00.000Z",
      },
      {
        id: "metrics-2",
        submissionId: "submission-2",
        battleId: "battle-1",
        userId: "user-2",
        themeId: "theme-1",
        battlePackId: "pack-1",
        prompt: "Make the chart complain.",
        mutationRule: "Add a warning label.",
        totalAssetsUsed: 1,
        uniqueSectionsUsed: 1,
        textLayersCount: 0,
        imageLayersCount: 1,
        effectsCount: 0,
        submittedSecondsBeforeDeadline: 10,
        finalRank: 4,
        totalPoints: 1,
        goldVotes: 0,
        silverVotes: 0,
        bronzeVotes: 1,
        createdAt: "2026-01-01T00:00:50.000Z",
        updatedAt: "2026-01-01T00:02:00.000Z",
      },
    ];
    const usage = [
      ...parseCanvasAssetUsage({
        version: 1,
        width: 1080,
        height: 1080,
        background: "#120507",
        nodes: [{
          id: "asset-1",
          type: "asset",
          materialAssetId: "asset-face",
          assetUrl: "/face.svg",
          name: "Face",
          category: "face-organs",
          x: 0,
          y: 0,
          width: 100,
          height: 100,
          rotation: 0,
        }],
      }, context),
      ...parseCanvasAssetUsage({
        version: 1,
        width: 1080,
        height: 1080,
        background: "#120507",
        nodes: [{
          id: "asset-2",
          type: "asset",
          materialAssetId: "asset-face",
          assetUrl: "/face.svg",
          name: "Face",
          category: "face-organs",
          x: 10,
          y: 10,
          width: 100,
          height: 100,
          rotation: 0,
        }],
      }, { ...context, submissionId: "submission-2", userId: "user-2" }),
    ];

    const rollups = calculateIntelligenceRollups(usage, metrics);
    assert.equal(rollups.assetRollups.length, 1);
    assert.equal(rollups.assetRollups[0].timesUsed, 2);
    assert.equal(rollups.assetRollups[0].submissionsCount, 2);
    assert.equal(rollups.assetRollups[0].winsCount, 1);
    assert.equal(rollups.assetRollups[0].podiumsCount, 1);
    assert.equal(rollups.assetRollups[0].avgPoints, 4);
    assert.equal(rollups.promptRollups[0].battlesCount, 1);
    assert.equal(rollups.promptRollups[0].avgVoteSpread, 6);
  });

  it("records picked-but-removed assets separately and keeps them out of rollups", () => {
    const scene: CanvasScene = {
      version: 1,
      width: 1080,
      height: 1080,
      background: "#120507",
      nodes: [{
        id: "asset-1",
        type: "asset",
        materialAssetId: "asset-face",
        assetUrl: "/face.svg",
        name: "Face",
        category: "face-organs",
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
      }],
    };
    const pickedRows = buildPickedUsageRows(["asset-face", "asset-effect"], scene, context);
    assert.equal(pickedRows.length, 1, "surviving asset must not get a picked row");
    assert.equal(pickedRows[0].materialAssetId, "asset-effect");
    assert.equal(pickedRows[0].usageKind, "picked");
    assert.equal(pickedRows[0].sectionName, "Contaminants");

    const submittedRows = parseCanvasAssetUsage(scene, context);
    const rollups = calculateIntelligenceRollups([...submittedRows, ...pickedRows], []);
    assert.equal(rollups.assetRollups.length, 1);
    assert.equal(rollups.assetRollups[0].materialAssetId, "asset-face");
  });

  it("assembles engine replay battles from finalized captures only", () => {
    const scene: CanvasScene = {
      version: 1,
      width: 1080,
      height: 1080,
      background: "#120507",
      nodes: [{
        id: "asset-1",
        type: "asset",
        materialAssetId: "asset-face",
        assetUrl: "/face.svg",
        name: "Face",
        category: "face-organs",
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
      }],
    };
    const submitted = parseCanvasAssetUsage(scene, context);
    const picked = buildPickedUsageRows(["asset-face", "asset-effect"], scene, context);
    const metrics: SubmissionMetrics = {
      id: "metrics-1",
      submissionId: "submission-1",
      battleId: "battle-1",
      userId: "user-1",
      themeId: "theme-1",
      battlePackId: "pack-1",
      prompt: "Make the chart complain.",
      mutationRule: "Add a warning label.",
      totalAssetsUsed: 1,
      uniqueSectionsUsed: 1,
      textLayersCount: 0,
      imageLayersCount: 1,
      effectsCount: 0,
      submittedSecondsBeforeDeadline: 20,
      finalRank: 1,
      totalPoints: 7,
      goldVotes: 2,
      silverVotes: 0,
      bronzeVotes: 1,
      createdAt: "2026-01-01T00:00:40.000Z",
      updatedAt: "2026-01-01T00:02:00.000Z",
    };
    const meta = new Map([["battle-1", { finishedAt: "2026-01-01T00:03:00.000Z", offeredAssetIds: ["asset-face", "asset-effect", "asset-bench"] }]]);
    const battles = assembleEngineBattles([...submitted, ...picked], [metrics], meta);
    assert.equal(battles.length, 1);
    assert.equal(battles[0].finishedAt, "2026-01-01T00:03:00.000Z");
    assert.deepEqual(battles[0].offeredAssetIds, ["asset-face", "asset-effect", "asset-bench"]);
    assert.equal(battles[0].entries.length, 1);
    assert.equal(battles[0].entries[0].points, 7);
    assert.equal(battles[0].entries[0].assets.length, 1);
    assert.deepEqual(battles[0].entries[0].pickedOnlyAssetIds, ["asset-effect"]);

    const unfinished = assembleEngineBattles([...submitted, ...picked], [{ ...metrics, finalRank: null }], meta);
    assert.equal(unfinished.length, 0, "battles without final ranks must not enter the replay");
  });

  it("does not let intelligence failures crash gameplay wrappers", async () => {
    const originalWarn = console.warn;
    const warnings: unknown[][] = [];
    console.warn = (...args: unknown[]) => warnings.push(args);
    try {
      const result = await runIntelligenceSafely("test failure", async () => {
        throw new Error("simulated intelligence failure");
      });
      assert.equal(result, null);
      assert.equal(warnings.length, 1);
    } finally {
      console.warn = originalWarn;
    }
  });
});
