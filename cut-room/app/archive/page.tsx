"use client";

import { useEffect, useState } from "react";
import { ArcadeLink } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { backendLabel, listFinishedBattles } from "@/lib/game/service";
import { calculateRanking, hasScoredResult } from "@/lib/game/ranking";
import type { BattleBundle } from "@/lib/game/types";

export default function ArchivePage() {
  const [battles, setBattles] = useState<BattleBundle[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listFinishedBattles()
      .then(setBattles)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Archive unavailable."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-3">Permanent Case Files</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.1em]">Battle Archive</h1>
        </div>
        <StatusLamp label={backendLabel()} active />
      </div>
      {error ? <Panel>{error}</Panel> : null}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((card) => (
            <Panel className="animate-pulse" key={card} label="Loading Case File">
              <div className="mb-4 aspect-[4/3] bg-blood/15" />
              <div className="mb-3 h-4 w-2/3 bg-blood/20" />
              <div className="h-3 w-1/2 bg-blood/10" />
            </Panel>
          ))}
        </div>
      ) : null}
      {!loading && !error && battles.length === 0 ? (
        <Panel label="No Procedures Logged">
          <p className="mb-6 text-sm text-muted">Finished battles will be preserved here after voting concludes.</p>
          <ArcadeLink href="/create">Start First Battle</ArcadeLink>
        </Panel>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {battles.map((bundle) => {
          const winner = calculateRanking(bundle)[0];
          const scored = hasScoredResult(bundle);
          const champion = scored ? winner : undefined;
          return (
            <Panel className="group flex flex-col transition hover:border-alert" key={bundle.battle.id} label={`Case // ${bundle.battle.roomCode}`}>
              {champion ? (
                <img
                  alt={`Winner of ${bundle.battle.title}`}
                  className="mb-4 aspect-[4/3] w-full border border-blood/40 bg-theater object-contain transition group-hover:border-alert/60"
                  src={champion.submission.imageUrl}
                />
              ) : (
                <div className="mb-4 flex aspect-[4/3] items-center justify-center border border-dashed border-blood/40 text-xs uppercase text-muted">
                  No Winning Image
                </div>
              )}
              <h2 className="mb-3 text-base font-bold uppercase tracking-[0.13em]">{bundle.battle.title}</h2>
              <p className="mb-1 text-[11px] uppercase tracking-[0.14em] text-gold">
                {scored ? "Winner" : "Outcome"} {"//"} {champion?.player?.displayName ?? "No Official Winner"}
              </p>
              <p className="mb-5 text-xs text-muted">
                {scored ? `${champion?.points ?? 0} points / ` : ""}{bundle.submissions.length} submissions
              </p>
              <ArcadeLink className="mt-auto w-full" href={`/battle/${bundle.battle.roomCode}/results`} variant="secondary">
                View Case
              </ArcadeLink>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
