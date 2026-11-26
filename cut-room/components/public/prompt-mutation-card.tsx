"use client";

import type { Battle } from "@/lib/game/types";

function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.max(0, seconds) % 60).padStart(2, "0")}`;
}

export function PromptMutationCard({
  battle,
  hostLine,
  mutationSeconds,
  mutationVisible,
}: {
  battle: Battle;
  hostLine?: string;
  mutationSeconds: number;
  mutationVisible: boolean;
}) {
  return (
    <section className="site-shell relative rounded-[22px] border border-white/10 bg-[#27251f] p-4 shadow-[0_18px_45px_rgba(0,0,0,.25)]">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">Prompt</p>
      <p className="mt-2 text-lg font-black uppercase leading-tight tracking-[-0.02em] text-bone">
        {battle.prompt}
      </p>
      <div className={`mt-4 rounded-2xl border p-3 ${
        mutationVisible ? "mutation-strike border-alert bg-alert/15 text-alert" : "border-blood/35 bg-black/20 text-muted"
      }`}>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em]">
          {mutationVisible ? "Mutation Revealed" : `Mutation in ${clock(mutationSeconds)}`}
        </p>
        <p className="mt-1 text-sm uppercase tracking-[0.08em] text-bone">
          {mutationVisible ? battle.mutationRule : "Keep cutting. The clock has another instruction sealed."}
        </p>
      </div>
      {hostLine ? (
        <p className="mt-3 rounded-2xl border border-blood/25 bg-black/20 px-3 py-2 text-xs uppercase tracking-[0.12em] text-muted">
          Host: <span className="text-bone">{hostLine}</span>
        </p>
      ) : null}
    </section>
  );
}
