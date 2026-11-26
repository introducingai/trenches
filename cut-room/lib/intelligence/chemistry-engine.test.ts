import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_ELO,
  computeEngineStats,
  pairKey,
  type EngineBattleInput,
  type EngineEntryAsset,
} from "./chemistry-engine";

function entryAsset(materialAssetId: string, patch: Partial<EngineEntryAsset> = {}): EngineEntryAsset {
  return {
    materialAssetId,
    width: 300,
    height: 300,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    layerIndex: 0,
    ...patch,
  };
}

function battle(patch: Partial<EngineBattleInput> = {}): EngineBattleInput {
  return {
    battleId: "battle-1",
    finishedAt: "2026-07-01T00:00:00.000Z",
    offeredAssetIds: ["face", "prop", "caption", "bench"],
    entries: [
      {
        submissionId: "winner",
        points: 9,
        assets: [entryAsset("face"), entryAsset("prop", { layerIndex: 1 })],
        pickedOnlyAssetIds: [],
      },
      {
        submissionId: "loser",
        points: 0,
        assets: [entryAsset("caption")],
        pickedOnlyAssetIds: ["bench"],
      },
    ],
    ...patch,
  };
}

function statsFor(computation: ReturnType<typeof computeEngineStats>, assetId: string) {
  const stats = computation.assetStats.find((entry) => entry.materialAssetId === assetId);
  assert.ok(stats, `expected engine stats for ${assetId}`);
  return stats;
}

describe("chemistry engine", () => {
  it("orders pair keys canonically", () => {
    assert.deepEqual(pairKey("b", "a"), ["a", "b"]);
    assert.deepEqual(pairKey("a", "b"), ["a", "b"]);
  });

  it("moves winning assets above the default elo and losers below", () => {
    const computation = computeEngineStats([battle()]);
    assert.ok(statsFor(computation, "face").elo > DEFAULT_ELO);
    assert.ok(statsFor(computation, "prop").elo > DEFAULT_ELO);
    assert.ok(statsFor(computation, "caption").elo < DEFAULT_ELO);
    assert.equal(statsFor(computation, "face").battlesSeen, 1);
    assert.equal(statsFor(computation, "caption").battlesSeen, 1);
  });

  it("keeps elo still on all-tie battles between equal-rated assets", () => {
    const computation = computeEngineStats([
      battle({
        entries: [
          { submissionId: "one", points: 3, assets: [entryAsset("face")], pickedOnlyAssetIds: [] },
          { submissionId: "two", points: 3, assets: [entryAsset("caption")], pickedOnlyAssetIds: [] },
        ],
      }),
    ]);
    assert.equal(statsFor(computation, "face").elo, DEFAULT_ELO);
    assert.equal(statsFor(computation, "caption").elo, DEFAULT_ELO);
  });

  it("derives pick and survival rates from offered, picked, and submitted sets", () => {
    const computation = computeEngineStats([battle()]);
    // face: offered, picked, survived.
    assert.equal(statsFor(computation, "face").pickRate, 1);
    assert.equal(statsFor(computation, "face").survivalRate, 1);
    // bench: offered and placed mid-edit, but removed before submit.
    assert.equal(statsFor(computation, "bench").pickRate, 1);
    assert.equal(statsFor(computation, "bench").survivalRate, 0);
    assert.equal(statsFor(computation, "bench").battlesSeen, 0);
  });

  it("counts pair co-occurrence with weighted wins and losses", () => {
    const computation = computeEngineStats([battle()]);
    const [assetA, assetB] = pairKey("face", "prop");
    const pair = computation.pairStats.find((entry) => entry.assetA === assetA && entry.assetB === assetB);
    assert.ok(pair, "winner pair should exist");
    assert.equal(pair.coOccurrences, 1);
    assert.equal(pair.weightedWins, 9);
    assert.equal(pair.weightedLosses, 0);
    assert.ok(pair.chemistryScore !== null && pair.chemistryScore > 0);
    assert.equal(pair.lastSeen, "2026-07-01T00:00:00.000Z");
  });

  it("is idempotent: replaying the same history yields identical stats", () => {
    const history = [battle(), battle({ battleId: "battle-2", finishedAt: "2026-07-02T00:00:00.000Z" })];
    const nowIso = "2026-07-02T12:00:00.000Z";
    assert.deepEqual(computeEngineStats(history, nowIso), computeEngineStats(history, nowIso));
  });

  it("weights elo movement by canvas prominence", () => {
    const computation = computeEngineStats([
      battle({
        entries: [
          {
            submissionId: "winner",
            points: 9,
            assets: [
              entryAsset("subject", { width: 900, height: 900, layerIndex: 1 }),
              entryAsset("speck", { width: 40, height: 40, opacity: 0.4, layerIndex: 0 }),
            ],
            pickedOnlyAssetIds: [],
          },
          { submissionId: "loser", points: 0, assets: [entryAsset("caption")], pickedOnlyAssetIds: [] },
        ],
      }),
    ]);
    const subjectGain = statsFor(computation, "subject").elo - DEFAULT_ELO;
    const speckGain = statsFor(computation, "speck").elo - DEFAULT_ELO;
    assert.ok(subjectGain > speckGain, "dominant asset should move further than a barely-visible one");
    assert.ok(speckGain >= 0);
  });
});
