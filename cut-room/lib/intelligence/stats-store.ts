"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { DEFAULT_ELO } from "./chemistry-engine";
import type { AssetEngineStats, AssetPairStat } from "@/lib/game/types";

export { DEFAULT_ELO, pairKey } from "./chemistry-engine";

const ASSET_STATS_KEY = "meme-surgery:intelligence:asset-engine-stats-v1";
const PAIR_STATS_KEY = "meme-surgery:intelligence:asset-pair-stats-v1";

type Row = Record<string, any>;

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

export function defaultAssetStats(materialAssetId: string): AssetEngineStats {
  return {
    materialAssetId,
    elo: DEFAULT_ELO,
    battlesSeen: 0,
    pickRate: null,
    survivalRate: null,
  };
}

function mapPairRow(row: Row): AssetPairStat {
  return {
    assetA: row.asset_a,
    assetB: row.asset_b,
    coOccurrences: row.co_occurrences ?? 0,
    weightedWins: Number(row.weighted_wins ?? 0),
    weightedLosses: Number(row.weighted_losses ?? 0),
    chemistryScore: row.chemistry_score === null || row.chemistry_score === undefined ? null : Number(row.chemistry_score),
    lastSeen: row.last_seen ?? null,
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}

function pairToRow(pair: AssetPairStat) {
  return {
    asset_a: pair.assetA,
    asset_b: pair.assetB,
    co_occurrences: pair.coOccurrences,
    weighted_wins: pair.weightedWins,
    weighted_losses: pair.weightedLosses,
    chemistry_score: pair.chemistryScore,
    last_seen: pair.lastSeen,
    updated_at: pair.updatedAt,
  };
}

export async function getAssetEngineStats(): Promise<Map<string, AssetEngineStats>> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const stored = readJson<Record<string, Omit<AssetEngineStats, "materialAssetId">>>(ASSET_STATS_KEY, {});
    return new Map(Object.entries(stored).map(([materialAssetId, stats]) => [
      materialAssetId,
      { materialAssetId, ...stats },
    ]));
  }
  const { data, error } = await supabase
    .from("material_assets")
    .select("id,elo,battles_seen,pick_rate,survival_rate");
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((row: Row) => [
    row.id as string,
    {
      materialAssetId: row.id,
      elo: row.elo === null || row.elo === undefined ? DEFAULT_ELO : Number(row.elo),
      battlesSeen: row.battles_seen ?? 0,
      pickRate: row.pick_rate === null || row.pick_rate === undefined ? null : Number(row.pick_rate),
      survivalRate: row.survival_rate === null || row.survival_rate === undefined ? null : Number(row.survival_rate),
    },
  ]));
}

export async function upsertAssetEngineStats(updates: AssetEngineStats[]) {
  if (!updates.length) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const stored = readJson<Record<string, Omit<AssetEngineStats, "materialAssetId">>>(ASSET_STATS_KEY, {});
    updates.forEach(({ materialAssetId, ...stats }) => {
      stored[materialAssetId] = stats;
    });
    writeJson(ASSET_STATS_KEY, stored);
    return;
  }
  // Per-asset updates instead of upsert: partial upserts would need every
  // not-null material_assets column, and these rows always exist already.
  const results = await Promise.all(updates.map((stats) =>
    supabase
      .from("material_assets")
      .update({
        elo: stats.elo,
        battles_seen: stats.battlesSeen,
        pick_rate: stats.pickRate,
        survival_rate: stats.survivalRate,
      })
      .eq("id", stats.materialAssetId),
  ));
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
}

export async function getAssetPairStats(): Promise<AssetPairStat[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return readJson<AssetPairStat[]>(PAIR_STATS_KEY, []);
  const { data, error } = await supabase.from("asset_pair_stats").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapPairRow);
}

export async function upsertAssetPairStats(pairs: AssetPairStat[]) {
  if (!pairs.length) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const stored = readJson<AssetPairStat[]>(PAIR_STATS_KEY, []);
    const byKey = new Map(stored.map((pair) => [`${pair.assetA}:${pair.assetB}`, pair]));
    pairs.forEach((pair) => byKey.set(`${pair.assetA}:${pair.assetB}`, pair));
    writeJson(PAIR_STATS_KEY, Array.from(byKey.values()));
    return;
  }
  const { error } = await supabase
    .from("asset_pair_stats")
    .upsert(pairs.map(pairToRow), { onConflict: "asset_a,asset_b" });
  if (error) throw new Error(error.message);
}
