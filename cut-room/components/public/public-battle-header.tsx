"use client";

import Link from "next/link";
import type { Battle, BattleStatus } from "@/lib/game/types";
import { LanguageSwitcher } from "@/components/language-provider";
import { formatSol } from "@/lib/game/economy";
import { DevnetWalletStatus } from "@/components/devnet-wallet-status";

function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PublicBattleHeader({
  battle,
  phase,
  remaining,
}: {
  battle: Battle;
  phase: BattleStatus | null;
  remaining?: number;
}) {
  return (
    <header className="site-shell relative mb-4 rounded-[26px] border border-white/10 bg-[#27251f] p-4 shadow-[0_20px_60px_rgba(0,0,0,.3)] sm:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
        <Link className="flex items-center gap-2 text-xs font-black uppercase text-bone" href="/">
          <span className="grid size-8 rotate-[-5deg] place-items-center rounded-[10px] bg-[#eab183] text-[#181715] shadow-[3px_3px_0_#cb9973]">✂</span>
          Meme Surgery
        </Link>
        <div className="flex items-center gap-2">
          {battle.isWager ? <DevnetWalletStatus /> : null}
          <LanguageSwitcher compact />
          <span className="rounded-full border border-[#cb9973]/35 bg-[#cb9973]/10 px-3 py-2 text-[9px] font-black uppercase tracking-[.13em] text-[#e1c5a5]">{phase ?? battle.status}</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#eab183]">Room {battle.roomCode}</p>
          <h1 className="text-2xl font-black uppercase tracking-[-0.02em] text-bone sm:text-4xl">{battle.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-muted">
          <span className="rounded-full border border-white/10 bg-white/[.03] px-3 py-2">{battle.isRanked ? "Ranked" : "Private"}</span>
          {battle.isWager ? <span className="rounded-full border border-[#eab183]/35 bg-[#eab183]/10 px-3 py-2 font-black text-[#eab183]">DEVNET · {formatSol(battle.entryFeeLamports ?? 0)} SOL</span> : null}
          <span className="rounded-full border border-white/10 bg-white/[.03] px-3 py-2">{clock(battle.durationSeconds)}</span>
          {typeof remaining === "number" ? (
            <span className="rounded-full border border-alert/60 bg-alert/10 px-3 py-2 font-bold text-alert">
              {clock(remaining)}
            </span>
          ) : null}
        </div>
      </div>
      <p className="mt-4 max-w-4xl text-sm leading-relaxed text-muted sm:text-base">{battle.prompt}</p>
    </header>
  );
}
