"use client";

import { useEffect, useState } from "react";
import { ArcadeButton, ArcadeLink } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { AgentHostPanel } from "./agent-host-panel";
import { BattleHeader } from "./battle-header";
import { StateScreen } from "./state-screen";
import { calculateRanking, disqualifiedPlayers, hasScoredResult } from "@/lib/game/ranking";
import { useBattle } from "@/lib/game/use-battle";

export function ResultsClient({ code }: { code: string }) {
  const { bundle, loading, error, phase } = useBattle(code);
  const [copied, setCopied] = useState(false);
  const [revealing, setRevealing] = useState(false);

  useEffect(() => {
    if (phase !== "reveal") return;
    setRevealing(true);
    const timeout = window.setTimeout(() => setRevealing(false), 1200);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  if (loading) return <StateScreen loading message="Retrieving permanent case file..." />;
  if (error || !bundle) return <StateScreen message={error ?? "Battle unavailable."} />;
  if (phase !== "reveal" && phase !== "finished") {
    return <StateScreen message="This case file is not final. Voting is still in progress." />;
  }

  const ranking = calculateRanking(bundle);
  const scored = hasScoredResult(bundle);
  const winner = scored ? ranking[0] : undefined;
  const disqualified = disqualifiedPlayers(bundle);

  async function share() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {revealing ? (
        <div
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-theater/90"
          style={{ animation: "reveal-flash 1.2s ease-out forwards" }}
        >
          <div className="border-y border-alert px-10 py-7 text-center shadow-pulse">
            <p className="machine-label mb-3 text-alert">Ballots Tallied</p>
            <p className="text-3xl font-bold uppercase tracking-[0.22em] text-bone">Result Reveal</p>
          </div>
        </div>
      ) : null}
      <BattleHeader battle={bundle.battle} phase={phase} />
      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_360px]">
        <Panel label="Final Host Diagnosis">
          <p className="text-sm leading-relaxed text-muted">
            The case file is public. The medals have spoken. The host is now legally allowed to be dramatic.
          </p>
        </Panel>
        <AgentHostPanel bundle={bundle} compact phase={phase} />
      </div>
      {winner ? (
        <Panel
          className="reveal-rise mb-6 grid gap-6 border-alert md:grid-cols-[minmax(260px,420px)_1fr]"
          label="Winning Procedure"
          style={{ animationDelay: "850ms" }}
        >
          <img alt="Winning submission" className="aspect-[4/3] w-full border border-alert/60 bg-theater object-contain" src={winner.submission.imageUrl} />
          <div className="flex flex-col justify-center">
            <p className="machine-label mb-3 text-alert">First Place // {winner.points} Points</p>
            <h2 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">
              {winner.player?.displayName ?? "Anonymous Surgeon"}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">{bundle.battle.prompt}</p>
            <div className="mt-6 flex gap-4 text-xs uppercase tracking-[0.18em]">
              <span className="text-gold">Gold {winner.medals.gold}</span>
              <span className="text-silver">Silver {winner.medals.silver}</span>
              <span className="text-bronze">Bronze {winner.medals.bronze}</span>
            </div>
          </div>
        </Panel>
      ) : null}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="machine-label">
          {scored ? "Final Ranking" : "Unscored Case"} {"//"} Hash-ready result snapshot stored
        </p>
        <div className="flex gap-3">
          <ArcadeButton onClick={share} type="button" variant="secondary">
            {copied ? "Link Copied" : "Share Case"}
          </ArcadeButton>
          <ArcadeLink href="/archive" variant="quiet">
            Archive
          </ArcadeLink>
        </div>
      </div>
      {!scored && bundle.submissions.length > 0 ? (
        <Panel className="mb-5 border-alert/60" label="No Official Winner">
          <p className="text-sm text-muted">
            Fewer than four operators submitted before the deadline, so a complete blind medal ballot could not be issued.
          </p>
        </Panel>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ranking.map((entry, position) => (
          <Panel
            className="reveal-rise"
            key={entry.submission.id}
            label={
              scored
                ? `Rank ${String(position + 1).padStart(2, "0")} // ${entry.points} PTS`
                : `Submitted // Unscored`
            }
            style={{ animationDelay: `${1050 + position * 110}ms` }}
          >
            <img
              alt={`Submission ranked ${position + 1}`}
              className="mb-4 aspect-[4/3] w-full border border-blood/40 bg-theater object-contain"
              src={entry.submission.imageUrl}
            />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-bone">
              {entry.player?.displayName ?? "Anonymous Surgeon"}
            </p>
            <div className="mt-3 flex gap-3 text-[11px] uppercase tracking-[0.16em]">
              <span className="text-gold">G {entry.medals.gold}</span>
              <span className="text-silver">S {entry.medals.silver}</span>
              <span className="text-bronze">B {entry.medals.bronze}</span>
            </div>
          </Panel>
        ))}
      </div>
      {ranking.length === 0 ? (
        <Panel label="No Surviving Submissions">
          <p className="text-sm text-muted">Every operator missed the operating clock. This case closes without a winner.</p>
        </Panel>
      ) : null}
      {disqualified.length > 0 ? (
        <Panel className="mt-5" label="Disqualified // No Submission">
          <div className="flex flex-wrap gap-2">
            {disqualified.map((player) => (
              <span className="border border-alert/40 bg-alert/10 px-3 py-2 text-xs uppercase tracking-[0.14em] text-alert" key={player.id}>
                {player.displayName}
              </span>
            ))}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
