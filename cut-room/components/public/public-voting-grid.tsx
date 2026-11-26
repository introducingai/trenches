"use client";

import { useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { castVotes } from "@/lib/game/service";
import { remainingSeconds } from "@/lib/game/lifecycle";
import type { BattleBundle, BattleStatus, GuestUser, Medal } from "@/lib/game/types";

const allMedals: Medal[] = ["gold", "silver", "bronze"];

function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PublicVotingGrid({
  bundle,
  now,
  onBundle,
  onChanged,
  phase,
  user,
}: {
  bundle: BattleBundle;
  now: number;
  onBundle: (bundle: BattleBundle) => void;
  onChanged: () => Promise<void>;
  phase: BattleStatus | null;
  user: GuestUser | null;
}) {
  const [choices, setChoices] = useState<Partial<Record<Medal, string>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alreadyVoted = bundle.votes.some((vote) => vote.voterId === user?.id);
  const hasSubmission = bundle.submissions.some((submission) => submission.userId === user?.id);
  const eligible = bundle.submissions.filter((submission) => submission.userId !== user?.id);
  const medals = allMedals.slice(0, Math.min(3, eligible.length));
  const secondsLeft = remainingSeconds(bundle.battle.votingEndsAt, new Date(now));
  const votingSeconds = Math.max(1, bundle.battle.votingSeconds ?? 60);
  const progress = Math.max(0, Math.min(100, (secondsLeft / votingSeconds) * 100));
  const ballotCount = new Set(bundle.votes.map((vote) => vote.voterId)).size;
  const eligibleVoterCount = new Set(bundle.submissions.map((submission) => submission.userId)).size;
  const preparing = phase === "submitting_locked";

  function assign(medal: Medal, submissionId: string) {
    setChoices((current) => {
      const next = { ...current };
      medals.forEach((key) => {
        if (next[key] === submissionId) delete next[key];
      });
      next[medal] = submissionId;
      return next;
    });
  }

  async function submit() {
    if (!user || medals.some((medal) => !choices[medal])) return;
    setBusy(true);
    setError(null);
    try {
      const next = await castVotes(bundle, user, choices);
      if (next) onBundle(next);
      else await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit votes.");
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <section className="site-shell relative mx-auto max-w-2xl rounded-[28px] border border-[#cb9973]/35 bg-[#302c26] p-7 text-center sm:p-10">
        <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Verifying player</p>
        <h2 className="mt-3 text-4xl font-black uppercase tracking-[-.05em] text-bone">Preparing your ballot.</h2>
        <p className="mt-3 text-sm text-muted">Your seat must be identified before medals are assigned.</p>
      </section>
    );
  }

  if (preparing) {
    return (
      <section className="site-shell relative mx-auto max-w-2xl rounded-[28px] border border-[#cb9973]/35 bg-[#302c26] p-7 text-center sm:p-10">
        <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Submissions locked</p>
        <h2 className="mt-3 text-4xl font-black uppercase tracking-[-.05em] text-bone">Preparing blind ballot.</h2>
        <p className="mt-3 text-sm text-muted">Every device will enter voting together.</p>
        <div className="mx-auto mt-6 h-2 max-w-sm overflow-hidden rounded-full bg-white/10"><span className="block h-full w-2/3 animate-pulse rounded-full bg-[#cb9973]" /></div>
      </section>
    );
  }

  if (!hasSubmission) {
    return (
      <section className="site-shell relative mx-auto max-w-2xl rounded-[28px] border border-[#cb9973]/35 bg-[#302c26] p-7 text-center sm:p-10">
        <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Spectator mode</p>
        <h2 className="mt-3 text-4xl font-black uppercase tracking-[-.05em] text-bone">No submission this round.</h2>
        <p className="mt-3 text-sm text-muted">Only players with a locked meme vote. You will rejoin everyone for the final reveal.</p>
        <p className="mt-6 font-mono text-3xl font-black text-[#cb9973]">{clock(secondsLeft)}</p>
      </section>
    );
  }

  return (
    <div className="pb-10">
      <div className="site-shell relative mb-4 overflow-hidden rounded-[26px] border border-white/10 bg-[#27251f] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#eab183]">Round complete</p>
            <h2 className="mt-3 text-4xl font-black uppercase leading-none tracking-[-.05em] text-bone">Vote blind.</h2>
          </div>
          <div className="rounded-[16px] border border-[#eab183]/30 bg-[#eab183]/10 px-4 py-3 text-right">
            <p className="text-[9px] font-black uppercase tracking-[.15em] text-white/45">Voting closes</p>
            <p className="mt-1 font-mono text-2xl font-black text-[#eab183]">{clock(secondsLeft)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">{medals.length === 1 ? "Tap Gold on the other meme, then Lock vote. No other medal is required in this duel." : medals.length === 2 ? "Give Gold and Silver to the other memes." : "Give Gold, Silver and Bronze to three different memes."} Your own entry stays locked.</p>
        {bundle.battle.isWager ? <p className="mt-3 rounded-[14px] border border-gold/35 bg-gold/10 p-3 text-xs leading-relaxed text-gold">Devnet economy test: participant voting is not collusion-resistant. Production paid rooms require blind external juries.</p> : null}
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-gradient-to-r from-[#cb9973] to-[#eab183] transition-[width] duration-500" style={{ width: `${progress}%` }} /></div>
        <p className="mt-2 text-[10px] font-black uppercase tracking-[.14em] text-white/35">{ballotCount}/{eligibleVoterCount} ballots locked</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {bundle.submissions.map((submission, index) => {
          const own = submission.userId === user?.id;
          return (
            <article className={`site-shell relative rounded-[22px] border border-white/10 bg-[#27251f] p-3 ${own ? "opacity-50" : ""}`} key={submission.id}>
              <p className="mb-3 text-[10px] uppercase tracking-[0.18em] text-muted">{own ? "Your meme" : `Meme ${index + 1}`}</p>
              <img alt={`Submission ${index + 1}`} className="aspect-square w-full rounded-[16px] border border-white/10 bg-[#fff7e8] object-contain" src={submission.imageUrl} />
              {!own && !alreadyVoted ? (
                <div className={`mt-3 grid gap-2 ${medals.length === 1 ? "grid-cols-1" : medals.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
                  {medals.map((medal) => (
                    <button
                      className={`rounded-lg border px-2 py-2 text-xs font-bold uppercase ${
                        choices[medal] === submission.id ? "border-[#eab183] bg-[#eab183] text-[#181715]" : "border-white/10 bg-white/[.03] text-muted hover:border-[#cb9973]"
                      }`}
                      key={medal}
                      onClick={() => assign(medal, submission.id)}
                      type="button"
                    >
                      {medal}
                    </button>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      <div className="site-shell relative mt-4 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/10 bg-[#27251f] p-4">
        <p className="text-xs uppercase tracking-[0.16em] text-muted">
          {alreadyVoted ? `Ballot locked · waiting for ${Math.max(0, eligibleVoterCount - ballotCount)} player${eligibleVoterCount - ballotCount === 1 ? "" : "s"}` : secondsLeft <= 0 ? "Voting closed · counting ballots" : medals.length === 1 && choices.gold ? "Gold selected · ready to lock" : `Placed ${Object.keys(choices).length}/${medals.length} medal${medals.length === 1 ? "" : "s"}`}
        </p>
        <ArcadeButton disabled={busy || alreadyVoted || secondsLeft <= 0 || medals.length === 0 || medals.some((medal) => !choices[medal])} onClick={submit} type="button">
          {busy ? "Locking…" : medals.length === 1 ? "Lock vote" : "Lock votes"}
        </ArcadeButton>
      </div>
      {error ? <p className="mt-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
    </div>
  );
}
