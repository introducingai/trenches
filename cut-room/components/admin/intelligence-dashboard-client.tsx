"use client";

import { useEffect, useState } from "react";
import { ChemistryMatrixPanel } from "@/components/admin/chemistry-matrix-panel";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { backendLabel } from "@/lib/game/service";
import { getIntelligenceDashboard, type IntelligenceDashboard } from "@/lib/game/intelligence";

function numberLabel(value: number | null | undefined) {
  return value === null || value === undefined ? "-" : Math.round(value * 100) / 100;
}

export function IntelligenceDashboardClient() {
  const [dashboard, setDashboard] = useState<IntelligenceDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getIntelligenceDashboard()
      .then(setDashboard)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load intelligence dashboard."));
  }, []);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Admin Intelligence</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Meme Intelligence Data Capture</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            No AI models are running here yet. This room tracks material usage, submission metrics, and battle performance rollups.
          </p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <Panel label="Capture Totals">
        <div className="grid gap-3 sm:grid-cols-5">
          {[
            ["Themes", dashboard?.totals.themes ?? 0],
            ["Assets", dashboard?.totals.assets ?? 0],
            ["Analyzed", dashboard?.totals.analyzedAssets ?? 0],
            ["Usage Rows", dashboard?.totals.capturedUsageRows ?? 0],
            ["Measured Submissions", dashboard?.totals.measuredSubmissions ?? 0],
          ].map(([label, value]) => (
            <div className="border border-blood/35 bg-theater p-4" key={label}>
              <p className="machine-label">{label}</p>
              <p className="mt-2 text-3xl text-bone">{value}</p>
            </div>
          ))}
        </div>
      </Panel>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel label="Top Winning Assets">
          <div className="space-y-2">
            {(dashboard?.topWinningAssets ?? []).map((asset) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em] text-muted" key={asset.materialAssetId}>
                <span className="text-bone">{asset.materialAssetId.slice(0, 8)}</span>
                {` // wins ${asset.wins} // podiums ${asset.podiums} // avg rank ${numberLabel(asset.averageRank)}`}
              </p>
            ))}
            {!dashboard?.topWinningAssets.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No winning asset data yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Most Used Assets">
          <div className="space-y-2">
            {(dashboard?.mostUsedAssets ?? []).map((asset) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em] text-muted" key={asset.materialAssetId}>
                <span className="text-bone">{asset.materialAssetId.slice(0, 8)}</span>
                {` // used ${asset.timesUsed} // win rate ${numberLabel(asset.winRate)}`}
              </p>
            ))}
            {!dashboard?.mostUsedAssets.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No usage data yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Best Prompts">
          <div className="space-y-2">
            {(dashboard?.bestPrompts ?? []).map((prompt) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs text-muted" key={prompt.id}>
                <span className="text-bone">{prompt.prompt}</span><br />
                {`battles ${prompt.battlesCount} // submissions ${prompt.submissionsCount} // avg points ${numberLabel(prompt.avgPointsPerSubmission)}`}
              </p>
            ))}
            {!dashboard?.bestPrompts.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No prompt rollups yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Best Mutations">
          <div className="space-y-2">
            {(dashboard?.bestMutations ?? []).map((mutation) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs text-muted" key={mutation.id}>
                <span className="text-bone">{mutation.mutationRule}</span><br />
                {`battles ${mutation.battlesCount} // submissions ${mutation.submissionsCount} // avg points ${numberLabel(mutation.avgPointsPerSubmission)}`}
              </p>
            ))}
            {!dashboard?.bestMutations.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No mutation rollups yet.</p> : null}
          </div>
        </Panel>
      </div>
      <ChemistryMatrixPanel />
      <Panel className="mt-4" label="Unused Assets">
        <div className="grid gap-2 md:grid-cols-3">
          {(dashboard?.unusedAssets ?? []).map((asset) => (
            <p className="border border-blood/35 bg-theater p-3 text-xs text-muted" key={asset.id}>
              <span className="text-bone">{asset.name}</span><br />
              {asset.themeIds.length ? `themes ${asset.themeIds.length}` : "not assigned to a theme"}
            </p>
          ))}
          {!dashboard?.unusedAssets.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No unused material detected.</p> : null}
        </div>
      </Panel>
    </div>
  );
}
