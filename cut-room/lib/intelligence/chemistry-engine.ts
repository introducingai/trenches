import type { AssetEngineStats, AssetPairStat } from "@/lib/game/types";

export const DEFAULT_ELO = 1200;

/** Canonical pair key: smaller id first, matching the asset_pair_stats check constraint. */
export function pairKey(assetA: string, assetB: string): [string, string] {
  return assetA < assetB ? [assetA, assetB] : [assetB, assetA];
}

/**
 * Living Pack Engine statistical core (spec: LIVING_PACK_ENGINE.md §3).
 *
 * Pure and storage-free: callers assemble EngineBattleInput[] from captured
 * usage/metrics rows and replay ALL finished battles in chronological order.
 * Rebuilding from scratch on every finalize keeps the engine idempotent —
 * finalize can run any number of times per battle without double-counting,
 * matching how the v1 rollups already work.
 */

export const ELO_K_ESTABLISHED = 16;
export const ELO_K_PLACEMENT = 32;
export const ELO_PLACEMENT_BATTLES = 10;
/** Pseudo-observations pulled toward 0.5 when smoothing pair win rates. */
export const PAIR_SMOOTHING_PRIOR = 6;

export type EngineEntryAsset = {
  materialAssetId: string;
  /** Unscaled layer size; prominence falls back to 1 when unknown. */
  width: number | null;
  height: number | null;
  scaleX: number | null;
  scaleY: number | null;
  opacity: number | null;
  layerIndex: number;
};

export type EngineBattleEntry = {
  submissionId: string;
  /** Medal points this entry earned. */
  points: number;
  /** Assets present in the submitted scene. */
  assets: EngineEntryAsset[];
  /** Assets placed during editing but absent from the submitted scene. */
  pickedOnlyAssetIds: string[];
};

export type EngineBattleInput = {
  battleId: string;
  /** Chronological replay key. */
  finishedAt: string;
  /** Assets offered by the battle pack; empty when no pack snapshot exists. */
  offeredAssetIds: string[];
  entries: EngineBattleEntry[];
};

export type EngineComputation = {
  assetStats: AssetEngineStats[];
  pairStats: AssetPairStat[];
};

function eloExpectation(elo: number, versusElo: number) {
  return 1 / (1 + 10 ** ((versusElo - elo) / 400));
}

/** Canvas prominence: area x opacity x z-order percentile (spec §3.1). */
export function assetProminence(asset: EngineEntryAsset, teamSize: number) {
  const width = Math.abs((asset.width ?? 0) * (asset.scaleX ?? 1));
  const height = Math.abs((asset.height ?? 0) * (asset.scaleY ?? 1));
  const area = width > 0 && height > 0 ? width * height : 1;
  const opacity = asset.opacity === null ? 1 : Math.max(0.05, Math.min(1, asset.opacity));
  const zPercentile = teamSize > 0 ? (asset.layerIndex + 1) / teamSize : 1;
  return area * opacity * Math.max(0.1, Math.min(1, zPercentile));
}

/** Normalized entry results within one battle: winner 1, loser 0, ties 0.5. */
function entryScores(entries: EngineBattleEntry[]) {
  const points = entries.map((entry) => entry.points);
  const max = Math.max(...points);
  const min = Math.min(...points);
  return new Map(entries.map((entry) => [
    entry.submissionId,
    max === min ? 0.5 : (entry.points - min) / (max - min),
  ]));
}

type MutableAssetStats = {
  elo: number;
  battlesSeen: number;
  offeredBattles: number;
  pickedBattles: number;
  pickedOfferedBattles: number;
  survivedBattles: number;
};

type MutablePairStats = {
  coOccurrences: number;
  weightedWins: number;
  weightedLosses: number;
  lastSeen: string | null;
};

function blankAsset(): MutableAssetStats {
  return {
    elo: DEFAULT_ELO,
    battlesSeen: 0,
    offeredBattles: 0,
    pickedBattles: 0,
    pickedOfferedBattles: 0,
    survivedBattles: 0,
  };
}

export function computeEngineStats(battles: EngineBattleInput[], nowIso = new Date().toISOString()): EngineComputation {
  const assets = new Map<string, MutableAssetStats>();
  const pairs = new Map<string, MutablePairStats>();
  const asset = (id: string) => {
    const existing = assets.get(id);
    if (existing) return existing;
    const created = blankAsset();
    assets.set(id, created);
    return created;
  };

  const ordered = [...battles].sort((left, right) =>
    left.finishedAt.localeCompare(right.finishedAt) || left.battleId.localeCompare(right.battleId),
  );

  ordered.forEach((battle) => {
    if (!battle.entries.length) return;
    const scores = entryScores(battle.entries);
    const maxPoints = Math.max(...battle.entries.map((entry) => entry.points));

    // Pick / survival bookkeeping.
    const offered = new Set(battle.offeredAssetIds);
    const picked = new Set<string>();
    const survived = new Set<string>();
    battle.entries.forEach((entry) => {
      entry.assets.forEach((entryAsset) => {
        picked.add(entryAsset.materialAssetId);
        survived.add(entryAsset.materialAssetId);
      });
      entry.pickedOnlyAssetIds.forEach((assetId) => picked.add(assetId));
    });
    offered.forEach((assetId) => {
      const stats = asset(assetId);
      stats.offeredBattles += 1;
      if (picked.has(assetId)) stats.pickedOfferedBattles += 1;
    });
    picked.forEach((assetId) => {
      const stats = asset(assetId);
      stats.pickedBattles += 1;
      if (survived.has(assetId)) stats.survivedBattles += 1;
    });

    // ELO: every submission is a team of assets; medal performance is shared
    // by prominence. Expectations use pre-battle ratings, applied simultaneously.
    const participantIds = Array.from(survived);
    if (participantIds.length) {
      const preBattleElo = new Map(participantIds.map((assetId) => [assetId, asset(assetId).elo]));
      const battleAverageElo =
        participantIds.reduce((sum, assetId) => sum + (preBattleElo.get(assetId) ?? DEFAULT_ELO), 0) / participantIds.length;
      const observed = new Map<string, { weightedScore: number; totalShare: number }>();
      battle.entries.forEach((entry) => {
        if (!entry.assets.length) return;
        const score = scores.get(entry.submissionId) ?? 0.5;
        const teamProminence = entry.assets.map((entryAsset) => assetProminence(entryAsset, entry.assets.length));
        const teamTotal = teamProminence.reduce((sum, value) => sum + value, 0) || 1;
        entry.assets.forEach((entryAsset, index) => {
          const share = teamProminence[index] / teamTotal;
          const current = observed.get(entryAsset.materialAssetId) ?? { weightedScore: 0, totalShare: 0 };
          current.weightedScore += score * share;
          current.totalShare += share;
          observed.set(entryAsset.materialAssetId, current);
        });
      });
      observed.forEach((result, assetId) => {
        const stats = asset(assetId);
        const actual = result.totalShare > 0 ? result.weightedScore / result.totalShare : 0.5;
        const expected = eloExpectation(preBattleElo.get(assetId) ?? DEFAULT_ELO, battleAverageElo);
        const kBase = stats.battlesSeen < ELO_PLACEMENT_BATTLES ? ELO_K_PLACEMENT : ELO_K_ESTABLISHED;
        const kEffective = kBase * Math.min(1, result.totalShare);
        stats.elo = stats.elo + kEffective * (actual - expected);
        stats.battlesSeen += 1;
      });
    }

    // Pair chemistry: unordered co-occurrence within each submitted scene.
    battle.entries.forEach((entry) => {
      const uniqueIds = Array.from(new Set(entry.assets.map((entryAsset) => entryAsset.materialAssetId)));
      for (let first = 0; first < uniqueIds.length; first += 1) {
        for (let second = first + 1; second < uniqueIds.length; second += 1) {
          const [assetA, assetB] = pairKey(uniqueIds[first], uniqueIds[second]);
          const key = `${assetA}:${assetB}`;
          const pair = pairs.get(key) ?? { coOccurrences: 0, weightedWins: 0, weightedLosses: 0, lastSeen: null };
          pair.coOccurrences += 1;
          pair.weightedWins += entry.points;
          pair.weightedLosses += maxPoints - entry.points;
          pair.lastSeen = battle.finishedAt;
          pairs.set(key, pair);
        }
      }
    });
  });

  const assetStats: AssetEngineStats[] = Array.from(assets.entries()).map(([materialAssetId, stats]) => ({
    materialAssetId,
    elo: Math.round(stats.elo * 100) / 100,
    battlesSeen: stats.battlesSeen,
    pickRate: stats.offeredBattles > 0 ? stats.pickedOfferedBattles / stats.offeredBattles : null,
    survivalRate: stats.pickedBattles > 0 ? stats.survivedBattles / stats.pickedBattles : null,
  }));

  const eloById = new Map(assetStats.map((stats) => [stats.materialAssetId, stats.elo]));
  const pairStats: AssetPairStat[] = Array.from(pairs.entries()).map(([key, pair]) => {
    const [assetA, assetB] = key.split(":");
    return {
      assetA,
      assetB,
      coOccurrences: pair.coOccurrences,
      weightedWins: Math.round(pair.weightedWins * 100) / 100,
      weightedLosses: Math.round(pair.weightedLosses * 100) / 100,
      chemistryScore: pairChemistryScore(pair, eloById.get(assetA) ?? DEFAULT_ELO, eloById.get(assetB) ?? DEFAULT_ELO),
      lastSeen: pair.lastSeen,
      updatedAt: nowIso,
    };
  });

  return { assetStats, pairStats };
}

/**
 * Chemistry = smoothed pair win rate minus the win rate the individual ELOs
 * predict. Positive residual means the pair is more than the sum of its parts.
 */
function pairChemistryScore(
  pair: Pick<MutablePairStats, "weightedWins" | "weightedLosses">,
  eloA: number,
  eloB: number,
) {
  const observed =
    (pair.weightedWins + PAIR_SMOOTHING_PRIOR * 0.5) /
    (pair.weightedWins + pair.weightedLosses + PAIR_SMOOTHING_PRIOR);
  const expected = (eloExpectation(eloA, DEFAULT_ELO) + eloExpectation(eloB, DEFAULT_ELO)) / 2;
  return Math.round((observed - expected) * 1000) / 1000;
}

export function _chemistryEngineTestHelpers() {
  return { eloExpectation, pairChemistryScore, entryScores };
}
