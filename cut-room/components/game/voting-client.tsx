"use client";

import { type DragEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { AgentHostPanel } from "./agent-host-panel";
import { BattleHeader } from "./battle-header";
import { StateScreen } from "./state-screen";
import { castVotes } from "@/lib/game/service";
import { useBattle } from "@/lib/game/use-battle";
import type { Medal } from "@/lib/game/types";
import { disqualifiedPlayers } from "@/lib/game/ranking";

const medals: { id: Medal; label: string; style: string }[] = [
  { id: "gold", label: "Gold", style: "border-gold text-gold bg-gold/10" },
  { id: "silver", label: "Silver", style: "border-silver text-silver bg-silver/10" },
  { id: "bronze", label: "Bronze", style: "border-bronze text-bronze bg-bronze/10" },
];

export function VotingClient({ code }: { code: string }) {
  const router = useRouter();
  const { bundle, user, loading, error, phase } = useBattle(code);
  const [choices, setChoices] = useState<Partial<Record<Medal, string>>>({});
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [dragging, setDragging] = useState<Medal | null>(null);

  useEffect(() => {
    if (phase === "waiting") router.replace(`/battle/${code}/lobby`);
    if (phase === "countdown" || phase === "creating" || phase === "mutation_revealed") {
      router.replace(`/battle/${code}/surgery`);
    }
    if (phase === "reveal" || phase === "finished") router.replace(`/battle/${code}/results`);
  }, [phase, code, router]);

  if (loading) return <StateScreen loading message="Preparing blind review..." />;
  if (error || !bundle) return <StateScreen message={error ?? "Battle unavailable."} />;
  if (phase === "submitting_locked") {
    return <StateScreen loading message="Sealing entries and issuing blind ballots..." />;
  }

  const activeBundle = bundle;
  const alreadyVoted = bundle.votes.some((vote) => vote.voterId === user?.id);
  const disqualified = disqualifiedPlayers(bundle);
  const userDisqualified = disqualified.some((player) => player.userId === user?.id);
  const eligible = bundle.submissions.filter((submission) => submission.userId !== user?.id);
  const canVote = eligible.length >= 3;

  function assign(medal: Medal, submissionId: string) {
    setChoices((current) => {
      const next = { ...current };
      for (const key of Object.keys(next) as Medal[]) {
        if (next[key] === submissionId) delete next[key];
      }
      next[medal] = submissionId;
      return next;
    });
  }

  function beginDrag(event: DragEvent<HTMLButtonElement>, medal: Medal) {
    event.dataTransfer.setData("text/meme-medal", medal);
    event.dataTransfer.effectAllowed = "move";
    setDragging(medal);
  }

  function dropMedal(event: DragEvent<HTMLElement>, submissionId: string) {
    event.preventDefault();
    const medal = event.dataTransfer.getData("text/meme-medal") as Medal;
    if (medals.some((option) => option.id === medal)) assign(medal, submissionId);
    setDragging(null);
  }

  async function submitVotes() {
    if (!user || !choices.gold || !choices.silver || !choices.bronze) return;
    setBusy(true);
    setActionError(null);
    try {
      await castVotes(activeBundle, user, {
        gold: choices.gold,
        silver: choices.silver,
        bronze: choices.bronze,
      });
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Vote submission failed.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <BattleHeader battle={bundle.battle} phase={phase ?? undefined} />
      <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_340px]">
        <Panel label="Blind Review Protocol">
          <p className="text-sm text-muted">
            Diagnose the anonymous operations. Award each medal once, to three different submissions. Your own work is locked out.
          </p>
        </Panel>
        <AgentHostPanel bundle={bundle} compact phase={phase} />
      </div>
      {userDisqualified ? (
        <Panel label="Disqualified // Missed Submission">
          <p className="text-sm text-alert">
            Your operating table closed without a submitted image. Your ballot is locked while qualified operators complete review.
          </p>
        </Panel>
      ) : bundle.submissions.length === 0 ? (
        <Panel label="No Specimens Received">
          <p className="text-sm text-muted">The timer expired without a single successful operation. No ballot can be issued.</p>
        </Panel>
      ) : !canVote ? (
        <Panel label="Insufficient Submissions">
          <p className="text-sm text-muted">
            Three opponent submissions are required for medal placement. This procedure cannot be scored until enough operations are submitted.
          </p>
        </Panel>
      ) : (
        <>
          <Panel className="mb-5" label="Medal Tray // Drag Or Click">
            <div className="flex flex-wrap gap-3">
              {medals.map((medal) => (
                <button
                  className={`pixel-edge cursor-grab border px-5 py-3 text-xs font-bold uppercase tracking-[0.18em] active:cursor-grabbing ${medal.style} ${
                    dragging === medal.id ? "scale-105 shadow-pulse" : ""
                  }`}
                  disabled={alreadyVoted}
                  draggable={!alreadyVoted}
                  key={medal.id}
                  onDragEnd={() => setDragging(null)}
                  onDragStart={(event) => beginDrag(event, medal.id)}
                  type="button"
                >
                  {medal.label} Medal
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-muted">
              Drag a medal onto a specimen, or click a medal below its image.
            </p>
          </Panel>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {bundle.submissions.map((submission, index) => {
              const own = submission.userId === user?.id;
              return (
                <Panel
                  className={`${own ? "opacity-60" : ""} ${dragging && !own ? "border-alert/80" : ""}`}
                  key={submission.id}
                  label={own ? "Your Submission // Locked" : `Specimen ${String(index + 1).padStart(2, "0")}`}
                >
                  {!own && !alreadyVoted ? (
                    <div
                      className="mb-3 border border-dashed border-blood/50 py-2 text-center text-[10px] uppercase tracking-[0.16em] text-muted"
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => dropMedal(event, submission.id)}
                    >
                      {dragging ? `Drop ${dragging} here` : "Medal Drop Zone"}
                    </div>
                  ) : null}
                  <img
                    alt={`Anonymous submission ${index + 1}`}
                    className="mb-4 aspect-[4/3] w-full border border-blood/40 bg-theater object-contain"
                    src={submission.imageUrl}
                  />
                  {!own && !alreadyVoted ? (
                    <div className="grid grid-cols-3 gap-2">
                      {medals.map((medal) => (
                        <button
                          className={`border px-1 py-2 text-[10px] font-bold uppercase tracking-[0.13em] transition ${
                            choices[medal.id] === submission.id
                              ? medal.style
                              : "border-blood/40 text-muted hover:border-alert hover:text-bone"
                          }`}
                          key={medal.id}
                          onClick={() => assign(medal.id, submission.id)}
                          type="button"
                        >
                          {medal.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </Panel>
              );
            })}
          </div>
          <Panel className="mt-5 flex flex-wrap items-center justify-between gap-4" label="Medal Tray">
            <div className="flex flex-wrap gap-4 text-xs uppercase tracking-[0.16em]">
              {medals.map((medal) => (
                <span className={choices[medal.id] ? medal.style.split(" ").slice(1).join(" ") : "text-muted"} key={medal.id}>
                  {medal.label}: {choices[medal.id] ? "Placed" : "Empty"}
                </span>
              ))}
            </div>
            {alreadyVoted ? (
              <p className="text-xs uppercase tracking-[0.18em] text-monitor">Ballot sealed. Waiting for review board.</p>
            ) : (
              <ArcadeButton
                disabled={busy || !choices.gold || !choices.silver || !choices.bronze}
                onClick={submitVotes}
                type="button"
              >
                {busy ? "Sealing..." : "Seal Ballot"}
              </ArcadeButton>
            )}
          </Panel>
        </>
      )}
      {disqualified.length > 0 ? (
        <Panel className="mt-5" label="Disqualified Operators">
          <div className="flex flex-wrap gap-2">
            {disqualified.map((player) => (
              <span className="border border-alert/40 bg-alert/10 px-3 py-2 text-xs uppercase tracking-[0.14em] text-alert" key={player.id}>
                {player.displayName} {"//"} No Submit
              </span>
            ))}
          </div>
        </Panel>
      ) : null}
      {actionError ? <p className="mt-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{actionError}</p> : null}
    </div>
  );
}
