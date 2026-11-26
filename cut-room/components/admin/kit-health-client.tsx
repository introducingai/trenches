"use client";

import { useEffect, useState } from "react";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { backendLabel } from "@/lib/game/service";
import { computeThemeHealth, type ThemeHealthReport } from "@/lib/intelligence/kit-health";
import { scoreThemeChemistry, type MemeChemistryReport } from "@/lib/intelligence/meme-chemistry";

function pct(value: number) {
  return `${Math.round(value)}%`;
}

function assetLine(asset: ThemeHealthReport["topAssets"][number]) {
  return `${asset.asset.name} // used ${asset.timesUsed} // wins ${asset.wins} // score ${asset.score}`;
}

export function KitHealthClient({ themeId }: { themeId: string }) {
  const [health, setHealth] = useState<ThemeHealthReport | null>(null);
  const [chemistry, setChemistry] = useState<MemeChemistryReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([computeThemeHealth(themeId), scoreThemeChemistry(themeId)])
      .then(([nextHealth, nextChemistry]) => {
        setHealth(nextHealth);
        setChemistry(nextChemistry);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not compute kit health."));
  }, [themeId]);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Kit Health Dashboard</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">{health?.title ?? "Diagnosing theme..."}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Heuristic-only material diagnosis. No external AI, no neural nets, just usage, rollups, and lab feedback.
          </p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <div className="grid gap-4 lg:grid-cols-4">
        <Panel label="Health Summary">
          <p className="machine-label">Total Assets</p>
          <p className="mt-2 text-4xl text-bone">{health?.totalAssets ?? 0}</p>
        </Panel>
        <Panel label="Section Balance">
          <p className="machine-label">Score</p>
          <p className="mt-2 text-4xl text-monitor">{health ? pct(health.sectionBalance.score) : "-"}</p>
        </Panel>
        <Panel label="Repetition Risk">
          <p className="machine-label">Risk</p>
          <p className="mt-2 text-4xl text-alert">{health ? pct(health.assetUtilization.repetitionRisk) : "-"}</p>
        </Panel>
        <Panel label="Memetic Variety">
          <p className="machine-label">Score</p>
          <p className="mt-2 text-4xl text-gold">{health ? pct(health.assetUtilization.memeticVarietyScore) : "-"}</p>
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_420px]">
        <Panel label="Chemistry Score">
          <div className="grid gap-3 md:grid-cols-[180px_1fr]">
            <div>
              <p className="machine-label">Meme Chemistry v0</p>
              <p className={chemistry && chemistry.totalScore >= 65 ? "mt-2 text-5xl text-monitor" : "mt-2 text-5xl text-gold"}>{chemistry?.totalScore ?? "-"}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px] uppercase tracking-[0.12em]">
              <p className="border border-blood/35 bg-theater p-2 text-muted">Role<br /><span className="text-xl text-bone">{chemistry?.roleMixScore ?? "-"}</span></p>
              <p className="border border-blood/35 bg-theater p-2 text-muted">Recognition<br /><span className="text-xl text-bone">{chemistry?.recognitionScore ?? "-"}</span></p>
              <p className="border border-blood/35 bg-theater p-2 text-muted">Remix<br /><span className="text-xl text-bone">{chemistry?.remixabilityScore ?? "-"}</span></p>
              <p className="border border-blood/35 bg-theater p-2 text-muted">Safety<br /><span className="text-xl text-bone">{chemistry?.safetyScore ?? "-"}</span></p>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {(chemistry?.warnings ?? []).slice(0, 3).map((warning) => (
              <p className="border border-gold/40 bg-gold/10 p-2 text-[10px] uppercase tracking-[0.12em] text-gold" key={warning}>{warning}</p>
            ))}
            {(chemistry?.suggestions ?? []).slice(0, 2).map((suggestion) => (
              <p className="border border-blood/35 bg-theater p-2 text-[10px] uppercase tracking-[0.12em] text-muted" key={suggestion}>{suggestion}</p>
            ))}
          </div>
        </Panel>
        <Panel label="Warnings">
          <div className="space-y-2">
            {(health?.sectionBalance.warnings ?? []).map((warning) => (
              <p className="border border-gold/40 bg-gold/10 p-3 text-xs uppercase tracking-[0.12em] text-gold" key={warning}>{warning}</p>
            ))}
            {health && !health.sectionBalance.warnings.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No section warnings.</p> : null}
          </div>
        </Panel>
        <Panel label="Asset Utilization">
          <div className="grid grid-cols-2 gap-2 text-[10px] uppercase tracking-[0.12em]">
            <p className="border border-blood/35 bg-theater p-3 text-muted">Used<br /><span className="text-2xl text-bone">{health?.assetUtilization.usedAssets ?? 0}</span></p>
            <p className="border border-blood/35 bg-theater p-3 text-muted">Unused<br /><span className="text-2xl text-bone">{health?.assetUtilization.unusedAssets ?? 0}</span></p>
            <p className="border border-blood/35 bg-theater p-3 text-muted">Utilization<br /><span className="text-2xl text-bone">{health ? pct(health.assetUtilization.utilizationRate * 100) : "-"}</span></p>
            <p className="border border-blood/35 bg-theater p-3 text-muted">Avg Uses<br /><span className="text-2xl text-bone">{health?.assetUtilization.averageUses ?? 0}</span></p>
          </div>
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel label="Section Balance">
          <div className="space-y-2">
            {(health?.assetsBySection ?? []).map((section) => (
              <div className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em]" key={section.sectionId}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-bone">{section.sectionName}</span>
                  <span className="text-muted">{`${section.assetCount} assets // ${pct(section.score)}`}</span>
                </div>
                {section.warning ? <p className="mt-2 text-gold">{section.warning}</p> : null}
              </div>
            ))}
          </div>
        </Panel>
        <Panel label="Suggested Actions">
          <div className="space-y-2">
            {(health?.recommendations ?? []).map((recommendation) => (
              <p className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em] text-muted" key={`${recommendation.action}-${recommendation.detail}`}>
                <span className={recommendation.severity === "critical" ? "text-alert" : recommendation.severity === "warning" ? "text-gold" : "text-monitor"}>
                  {recommendation.action}
                </span><br />
                {recommendation.detail}
              </p>
            ))}
            {health && !health.recommendations.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No suggested actions yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Top Assets">
          <div className="space-y-2">
            {(health?.topAssets ?? []).map((asset) => <p className="border border-blood/35 bg-theater p-3 text-xs uppercase tracking-[0.12em] text-muted" key={asset.asset.id}>{assetLine(asset)}</p>)}
            {health && !health.topAssets.length ? <p className="text-xs uppercase tracking-[0.14em] text-muted">No high performers yet.</p> : null}
          </div>
        </Panel>
        <Panel label="Weak / Unused Assets">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="machine-label mb-2">Weak Assets</p>
              {(health?.weakAssets ?? []).map((asset) => <p className="mb-2 border border-blood/35 bg-theater p-2 text-[10px] uppercase text-muted" key={asset.asset.id}>{assetLine(asset)}</p>)}
            </div>
            <div>
              <p className="machine-label mb-2">Unused Assets</p>
              {(health?.unusedAssets ?? []).slice(0, 8).map((asset) => <p className="mb-2 border border-blood/35 bg-theater p-2 text-[10px] uppercase text-muted" key={asset.asset.id}>{asset.asset.name}</p>)}
            </div>
          </div>
        </Panel>
        <Panel label="Prompt Performance">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="machine-label mb-2">High Completion</p>
              {(health?.bestPrompts ?? []).map((prompt) => <p className="mb-2 border border-blood/35 bg-theater p-2 text-[10px] text-muted" key={prompt.id}>{prompt.prompt}<br />completion {prompt.avgCompletionRate === null ? "-" : pct(prompt.avgCompletionRate * 100)}</p>)}
            </div>
            <div>
              <p className="machine-label mb-2">Weak Output</p>
              {(health?.weakPrompts ?? []).map((prompt) => <p className="mb-2 border border-blood/35 bg-theater p-2 text-[10px] text-muted" key={prompt.id}>{prompt.prompt}<br />points {prompt.avgPointsPerSubmission ?? "-"}</p>)}
            </div>
          </div>
        </Panel>
        <Panel label="Mutation Performance">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="machine-label mb-2">High Performance</p>
              {(health?.bestMutations ?? []).map((mutation) => <p className="mb-2 border border-blood/35 bg-theater p-2 text-[10px] text-muted" key={mutation.id}>{mutation.mutationRule}<br />points {mutation.avgPointsPerSubmission ?? "-"}</p>)}
            </div>
            <div>
              <p className="machine-label mb-2">Low Performance</p>
              {(health?.weakMutations ?? []).map((mutation) => <p className="mb-2 border border-blood/35 bg-theater p-2 text-[10px] text-muted" key={mutation.id}>{mutation.mutationRule}<br />completion {mutation.avgCompletionRate === null ? "-" : pct(mutation.avgCompletionRate * 100)}</p>)}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
