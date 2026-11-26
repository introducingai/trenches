"use client";

import { useEffect, useMemo, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { backendLabel } from "@/lib/game/service";
import { analyzeAssetBasic, getAssetIntelligenceSummaries, type AssetIntelligenceSummary } from "@/lib/game/intelligence";

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function IntelligenceAssetsClient() {
  const [summaries, setSummaries] = useState<AssetIntelligenceSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const selected = summaries.find((summary) => summary.asset.id === selectedId) ?? summaries[0];

  async function refresh() {
    setSummaries(await getAssetIntelligenceSummaries());
  }

  useEffect(() => {
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load intelligence assets."));
  }, []);

  async function runAnalysis(assetId: string) {
    setBusyId(assetId);
    setError(null);
    try {
      await analyzeAssetBasic(assetId);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Basic analysis failed.");
    } finally {
      setBusyId(null);
    }
  }

  const visible = useMemo(() => summaries.filter((summary) =>
    `${summary.asset.name} ${summary.asset.tags.join(" ")} ${summary.latestAnalysis?.labels.join(" ") ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  ), [search, summaries]);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Meme Intelligence</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Asset Analysis</h1>
          <p className="mt-2 text-sm text-muted">Metadata-only analysis and usage telemetry. No external AI calls yet.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <Panel label="Asset Intelligence Queue">
          <input className="machine-input mb-4 px-2 py-2 text-xs" onChange={(event) => setSearch(event.target.value)} placeholder="Search labels, tags, names..." value={search} />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((summary) => (
              <button
                className={`border bg-theater p-3 text-left transition hover:border-alert ${selected?.asset.id === summary.asset.id ? "border-alert" : "border-blood/35"}`}
                key={summary.asset.id}
                onClick={() => setSelectedId(summary.asset.id)}
                type="button"
              >
                <img alt={summary.asset.name} className="h-24 w-full object-contain" src={summary.asset.thumbnailUrl ?? summary.asset.fileUrl} />
                <p className="mt-3 truncate text-xs font-bold uppercase tracking-[0.13em] text-bone">{summary.asset.name}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">
                  {summary.latestAnalysis ? "Analyzed" : "No analysis"} {"//"} used {summary.usage.timesUsed}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-1 text-center text-[9px] uppercase tracking-[0.1em] text-muted">
                  <span className="border border-blood/35 p-1">Win {percent(summary.usage.winRate)}</span>
                  <span className="border border-blood/35 p-1">Pod {percent(summary.usage.podiumRate)}</span>
                  <span className="border border-blood/35 p-1">Rank {summary.usage.averageRank ?? "-"}</span>
                </div>
              </button>
            ))}
          </div>
        </Panel>
        <Panel label="Analysis Console" className="self-start xl:sticky xl:top-5">
          {selected ? (
            <div className="space-y-4">
              <img alt={selected.asset.name} className="max-h-48 w-full border border-blood/35 bg-theater object-contain p-3" src={selected.asset.thumbnailUrl ?? selected.asset.fileUrl} />
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.13em] text-bone">{selected.asset.name}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">
                  {selected.asset.fileType} {"//"} {selected.asset.width ?? "?"} x {selected.asset.height ?? "?"}
                </p>
              </div>
              <ArcadeButton className="w-full px-3 py-2" disabled={busyId === selected.asset.id} onClick={() => runAnalysis(selected.asset.id)} type="button">
                {busyId === selected.asset.id ? "Analyzing..." : "Run Basic Analysis"}
              </ArcadeButton>
              <dl className="space-y-2 text-[10px] uppercase tracking-[0.12em]">
                <div className="flex justify-between gap-3"><dt className="text-muted">Labels</dt><dd className="text-right text-bone">{selected.latestAnalysis?.labels.join(", ") || "-"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Complexity</dt><dd className="text-bone">{selected.latestAnalysis?.visualComplexityScore ?? "-"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Remixability</dt><dd className="text-bone">{selected.latestAnalysis?.remixabilityScore ?? "-"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Legibility</dt><dd className="text-bone">{selected.latestAnalysis?.legibilityScore ?? "-"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Face</dt><dd className="text-bone">{selected.latestAnalysis?.hasFace ? "yes" : "no"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Transparency</dt><dd className="text-bone">{selected.latestAnalysis?.hasTransparency ? "yes" : "no"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Times Used</dt><dd className="text-bone">{selected.usage.timesUsed}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Win Rate</dt><dd className="text-bone">{percent(selected.usage.winRate)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Podium Rate</dt><dd className="text-bone">{percent(selected.usage.podiumRate)}</dd></div>
              </dl>
              {selected.latestAnalysis?.safetyNotes ? <p className="border border-gold/45 bg-gold/10 p-3 text-xs text-gold">{selected.latestAnalysis.safetyNotes}</p> : null}
            </div>
          ) : (
            <p className="text-sm text-muted">No assets found.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
