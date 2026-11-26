"use client";

import type { BattleBundle } from "@/lib/game/types";

export function PublicTallyView({ bundle }: { bundle: BattleBundle }) {
  const ballotCount = new Set(bundle.votes.map((vote) => vote.voterId)).size;
  const eligibleVoters = new Set(bundle.submissions.map((submission) => submission.userId)).size;

  return (
    <section className="site-shell relative mx-auto max-w-2xl overflow-hidden rounded-[30px] border border-[#cb9973]/40 bg-[#302c26] p-7 text-center shadow-[0_30px_100px_rgba(0,0,0,.4)] sm:p-10">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#cb9973] via-[#eab183] to-[#cb9973]" />
      <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Ballot sealed</p>
      <h2 className="mt-4 text-5xl font-black uppercase leading-[.86] tracking-[-.06em] text-bone">Counting<br /><span className="text-[#cb9973]">the damage.</span></h2>
      <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted">The round record is locked. Every player will see the same final count.</p>
      <div className="mx-auto mt-7 grid max-w-sm grid-cols-3 gap-2">
        <div className="rounded-[16px] border border-white/10 bg-white/[.04] p-3"><p className="text-2xl font-black text-bone">{bundle.submissions.length}</p><p className="mt-1 text-[9px] font-black uppercase tracking-[.12em] text-white/35">Memes</p></div>
        <div className="rounded-[16px] border border-white/10 bg-white/[.04] p-3"><p className="text-2xl font-black text-bone">{ballotCount}/{eligibleVoters}</p><p className="mt-1 text-[9px] font-black uppercase tracking-[.12em] text-white/35">Ballots</p></div>
        <div className="rounded-[16px] border border-white/10 bg-white/[.04] p-3"><p className="text-2xl font-black text-bone">{bundle.votes.length}</p><p className="mt-1 text-[9px] font-black uppercase tracking-[.12em] text-white/35">Medals</p></div>
      </div>
      <div className="mx-auto mt-7 h-2 max-w-sm overflow-hidden rounded-full bg-white/10"><span className="block h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-[#cb9973] to-[#eab183]" /></div>
    </section>
  );
}
