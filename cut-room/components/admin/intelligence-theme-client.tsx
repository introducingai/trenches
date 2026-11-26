"use client";

import { useCallback, useEffect, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { backendLabel } from "@/lib/game/service";
import { computeBattleStats, getThemeHealth, type ThemeHealth } from "@/lib/game/intelligence";

function percent(value: number | null) {
  return value === null ? "-" : `${Math.round(value * 100)}%`;
}

export function IntelligenceThemeClient({ themeId }: { themeId: string }) {
  const [health, setHealth] = useState<ThemeHealth | null>(null);
  const [battleId, setBattleId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setHealth(await getThemeHealth(themeId));
  }, [themeId]);

  useEffect(() => {
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load theme intelligence."));
  }, [refresh]);

  async function compute() {
    if (!battleId.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await computeBattleStats(battleId.trim());
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Battle stats failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Meme Intelligence</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Theme Health</h1>
          <p className="mt-2 text-sm text-muted">{health?.title ?? "Loading theme diagnosis..."}</p>
          <a className="mt-3 inline-block text-[10px] uppercase tracking-[0.14em] text-monitor underline decoration-monitor/40" href={`/admin/intelligence/themes/${themeId}/health`}>
            Open Kit Health Dashboard
          </a>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <div className="mb-5 grid gap-4 md:grid-cols-[1fr_420px]">
        <Panel label="Patient Status">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border border-blood/35 bg-theater p-4"><p className="machine-label">Assets</p><p className="mt-2 text-3xl text-bone">{health?.assetCount ?? 0}</p></div>
            <div className="border border-blood/35 bg-theater p-4"><p className="machine-label">Overused</p><p className="mt-2 text-3xl text-alert">{health?.overusedAssets.length ?? 0}</p></div>
            <div className="border border-blood/35 bg-theater p-4"><p className="machine-label">Underused</p><p className="mt-2 text-3xl text-gold">{health?.underusedAssets.length ?? 0}</p></div>
          </div>
        </Panel>
        <Panel label="Compute Battle Stats">
          <p className="mb-3 text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
            Paste a battle UUID after finishing a test battle to update prompt and mutation performance.
          </p>
          <input className="machine-input mb-3 px-2 py-2 text-xs" onChange={(event) => setBattleId(event.target.value)} placeholder="battle id" value={battleId} />
          <ArcadeButton className="w-full px-3 py-2" disabled={busy || !battleId.trim()} onClick={compute} type="button">
            {busy ? "Computing..." : "Compute Battle Stats"}
          </ArcadeButton>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel label="Section Balance">
          <div className="space-y-2">
            {health?.sectionBalance.map((section) => (
              <div className="flex items-center justify-between border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em]" key={section.sectionName}>
                <span className="text-bone">{section.sectionName}</span>
                <span className="text-muted">{`${section.sectionType} // ${section.count}`}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel label="Asset Usage">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="machine-label mb-2">Overused Assets</p>
              {(health?.overusedAssets ?? []).map((asset) => <p className="mb-1 border border-blood/35 p-2 text-[10px] uppercase text-muted" key={asset.materialAssetId}>{`${asset.materialAssetId.slice(0, 8)} // used ${asset.timesUsed}`}</p>)}
            </div>
            <div>
              <p className="machine-label mb-2">Underused Assets</p>
              {(health?.underusedAssets ?? []).map((asset) => <p className="mb-1 border border-blood/35 p-2 text-[10px] uppercase text-muted" key={asset.materialAssetId}>{`${asset.materialAssetId.slice(0, 8)} // used ${asset.timesUsed}`}</p>)}
            </div>
          </div>
        </Panel>
        <Panel label="Prompt Performance">
          <div className="space-y-2">
            {(health?.bestPrompts ?? []).map((prompt) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs text-muted" key={prompt.id}>
                <span className="text-bone">{prompt.prompt}</span><br />
                {`completion ${percent(prompt.avgCompletionRate)} // spread ${prompt.avgVoteSpread ?? "-"} // battles ${prompt.battlesCount}`}
              </p>
            ))}
            {!health?.bestPrompts.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No prompt stats yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Mutation Performance">
          <div className="space-y-2">
            {(health?.mutationPerformance ?? []).map((mutation) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs text-muted" key={mutation.id}>
                <span className="text-bone">{mutation.mutationRule}</span><br />
                {`completion ${percent(mutation.avgCompletionRate)} // spread ${mutation.avgVoteSpread ?? "-"} // battles ${mutation.battlesCount}`}
              </p>
            ))}
            {!health?.mutationPerformance.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No mutation stats yet.</p> : null}
          </div>
        </Panel>
      </div>
    </div>
  );
}
