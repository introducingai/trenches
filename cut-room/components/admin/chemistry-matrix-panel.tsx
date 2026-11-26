"use client";

import { useEffect, useMemo, useState } from "react";
import { Panel } from "@/components/ui/panel";
import { getMaterialAssets } from "@/lib/game/material-bank";
import { DEFAULT_ELO, getAssetEngineStats, getAssetPairStats, pairKey } from "@/lib/intelligence/stats-store";
import type { AssetEngineStats, AssetPairStat, MaterialAsset } from "@/lib/game/types";

const MATRIX_LIMIT = 12;

type MatrixData = {
  assets: MaterialAsset[];
  pairs: AssetPairStat[];
  engineStats: Map<string, AssetEngineStats>;
};

function shortName(asset: MaterialAsset | undefined, assetId: string) {
  if (!asset) return assetId.slice(0, 8);
  return asset.name.length > 14 ? `${asset.name.slice(0, 13)}…` : asset.name;
}

/** Green for positive chemistry, red for negative, intensity by magnitude. */
function heatColor(score: number | null) {
  if (score === null) return "transparent";
  const intensity = Math.min(1, Math.abs(score) * 2.5);
  return score >= 0
    ? `rgba(74, 222, 128, ${0.12 + intensity * 0.55})`
    : `rgba(248, 113, 113, ${0.12 + intensity * 0.55})`;
}

function formatScore(value: number | null) {
  if (value === null) return "-";
  return (value >= 0 ? "+" : "") + value.toFixed(3);
}

export function ChemistryMatrixPanel() {
  const [data, setData] = useState<MatrixData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getMaterialAssets().catch(() => [] as MaterialAsset[]),
      getAssetPairStats().catch(() => [] as AssetPairStat[]),
      getAssetEngineStats().catch(() => new Map<string, AssetEngineStats>()),
    ])
      .then(([assets, pairs, engineStats]) => setData({ assets, pairs, engineStats }))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load chemistry matrix."));
  }, []);

  const matrix = useMemo(() => {
    if (!data) return null;
    const activity = new Map<string, number>();
    data.pairs.forEach((pair) => {
      activity.set(pair.assetA, (activity.get(pair.assetA) ?? 0) + pair.coOccurrences);
      activity.set(pair.assetB, (activity.get(pair.assetB) ?? 0) + pair.coOccurrences);
    });
    const matrixAssetIds = Array.from(activity.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, MATRIX_LIMIT)
      .map(([assetId]) => assetId);
    const pairByKey = new Map(data.pairs.map((pair) => [`${pair.assetA}:${pair.assetB}`, pair]));
    const assetById = new Map(data.assets.map((asset) => [asset.id, asset]));
    const topPairs = [...data.pairs]
      .filter((pair) => pair.chemistryScore !== null)
      .sort((left, right) => (right.chemistryScore ?? 0) - (left.chemistryScore ?? 0))
      .slice(0, 8);
    const eloBoard = Array.from(data.engineStats.values())
      .filter((stats) => stats.battlesSeen > 0)
      .sort((left, right) => right.elo - left.elo)
      .slice(0, 8);
    return { matrixAssetIds, pairByKey, assetById, topPairs, eloBoard };
  }, [data]);

  const pairAt = (rowId: string, columnId: string) => {
    if (!matrix || rowId === columnId) return null;
    const [first, second] = pairKey(rowId, columnId);
    return matrix.pairByKey.get(`${first}:${second}`) ?? null;
  };

  return (
    <>
      <Panel className="mt-4" label="Pair Chemistry Matrix">
        {error ? <p className="mb-3 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
        {matrix && matrix.matrixAssetIds.length >= 2 ? (
          <div className="overflow-x-auto">
            <table className="border-collapse text-[10px] uppercase tracking-[0.08em] text-muted">
              <thead>
                <tr>
                  <th className="border border-blood/35 bg-theater p-2 text-left text-bone">asset</th>
                  {matrix.matrixAssetIds.map((columnId) => (
                    <th className="border border-blood/35 bg-theater p-2 text-left align-bottom" key={columnId}>
                      <span className="inline-block max-w-[72px] break-words text-bone">
                        {shortName(matrix.assetById.get(columnId), columnId)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.matrixAssetIds.map((rowId) => (
                  <tr key={rowId}>
                    <th className="border border-blood/35 bg-theater p-2 text-left text-bone">
                      {shortName(matrix.assetById.get(rowId), rowId)}
                    </th>
                    {matrix.matrixAssetIds.map((columnId) => {
                      const pair = pairAt(rowId, columnId);
                      return (
                        <td
                          className="border border-blood/35 p-2 text-center"
                          key={columnId}
                          style={{ background: rowId === columnId ? "rgba(120, 120, 120, 0.15)" : heatColor(pair?.chemistryScore ?? null) }}
                          title={pair
                            ? `co-occurrences ${pair.coOccurrences} // wins ${pair.weightedWins} // losses ${pair.weightedLosses}`
                            : rowId === columnId ? "" : "never co-occurred"}
                        >
                          {rowId === columnId ? "—" : pair ? formatScore(pair.chemistryScore) : "·"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs uppercase tracking-[0.14em] text-muted">
              Positive (green) pairs outperform what their individual ELOs predict — learned meme grammar. Top {MATRIX_LIMIT} assets by pair activity.
            </p>
          </div>
        ) : (
          <p className="text-xs uppercase tracking-[0.14em] text-muted">
            No pair chemistry yet. Finish battles (solo battles count) and the engine will start mapping which assets win together.
          </p>
        )}
      </Panel>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel label="Best Chemistry Pairs">
          <div className="space-y-2">
            {(matrix?.topPairs ?? []).map((pair) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em] text-muted" key={`${pair.assetA}:${pair.assetB}`}>
                <span className="text-bone">
                  {shortName(matrix?.assetById.get(pair.assetA), pair.assetA)}
                  {" + "}
                  {shortName(matrix?.assetById.get(pair.assetB), pair.assetB)}
                </span>
                {` // chemistry ${formatScore(pair.chemistryScore)} // seen together ${pair.coOccurrences}x`}
              </p>
            ))}
            {!matrix?.topPairs.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No scored pairs yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Asset ELO Board">
          <div className="space-y-2">
            {(matrix?.eloBoard ?? []).map((stats) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em] text-muted" key={stats.materialAssetId}>
                <span className="text-bone">{shortName(matrix?.assetById.get(stats.materialAssetId), stats.materialAssetId)}</span>
                {` // elo ${Math.round(stats.elo)} // battles ${stats.battlesSeen}`}
                {stats.pickRate !== null ? ` // pick ${Math.round(stats.pickRate * 100)}%` : ""}
                {stats.survivalRate !== null ? ` // survival ${Math.round(stats.survivalRate * 100)}%` : ""}
              </p>
            ))}
            {!matrix?.eloBoard.length ? (
              <p className="text-xs uppercase tracking-[0.14em] text-muted">
                No rated assets yet. Default ELO is {DEFAULT_ELO}; ratings move after finished battles.
              </p>
            ) : null}
          </div>
        </Panel>
      </div>
    </>
  );
}
