"use client";

import { ArcadeButton } from "@/components/ui/arcade-button";
import { LanguageSwitcher } from "@/components/language-provider";
import type { Battle } from "@/lib/game/types";
import { formatSol } from "@/lib/game/economy";
import { DevnetWalletStatus } from "@/components/devnet-wallet-status";

function clock(seconds: number) {
  return `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, "0")}:${String(Math.max(0, seconds) % 60).padStart(2, "0")}`;
}

function timerClass(remaining: number) {
  if (remaining <= 0) return "border-muted bg-muted/10 text-muted";
  if (remaining < 15) return "border-[#cb9973] bg-[#cb9973] text-[#181715] shadow-[0_0_34px_rgba(203,153,115,.32)]";
  if (remaining < 60) return "border-gold bg-gold/15 text-gold";
  return "border-monitor/60 bg-monitor/10 text-monitor";
}

export function InGameTopBar({
  battle,
  focusMode,
  onFocusToggle,
  onSubmit,
  playerCount,
  remaining,
  submissionCount,
  submitting,
  submitted,
  submitDisabled,
  submitLabel,
}: {
  battle: Battle;
  focusMode: boolean;
  onFocusToggle: () => void;
  onSubmit: () => void;
  playerCount: number;
  remaining: number;
  submissionCount: number;
  submitting: boolean;
  submitted: boolean;
  submitDisabled: boolean;
  submitLabel: string;
}) {
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-3 border-b border-white/10 bg-[#181715]/95 px-3 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,.5)] backdrop-blur-xl sm:-mx-6 sm:px-6">
      <div className="mx-auto grid max-w-[1700px] grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3">
        {!focusMode ? (
          <div className="min-w-[62px]">
            <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/40">Room</p>
            <p className="mt-1 text-base font-black text-[#eab183] sm:text-lg">{battle.roomCode}</p>
          </div>
        ) : null}
        <div className={`justify-self-center rounded-[15px] border px-3 py-2 text-2xl font-black tabular-nums tracking-[-0.04em] sm:px-5 sm:text-4xl ${timerClass(remaining)}`}>
          {clock(remaining)}
        </div>
        <div className="flex items-center gap-1.5">
          {battle.isWager ? <DevnetWalletStatus compact /> : null}
          <LanguageSwitcher compact />
          {submitted ? (
            <p className={`rounded-xl border px-2 py-2 text-[8px] font-black uppercase tracking-[0.1em] sm:px-3 sm:text-[9px] ${submitting ? "border-gold/50 bg-gold/10 text-gold" : "border-monitor/50 bg-monitor/10 text-monitor"}`}>
              {submitting ? "Sending…" : "Sent ✓"}
            </p>
          ) : (
            <ArcadeButton className="min-h-11 px-3 py-2 text-xs sm:px-4" disabled={submitDisabled} onClick={onSubmit} type="button">
              {submitLabel}
            </ArcadeButton>
          )}
        </div>
        <div className="col-span-3 flex min-w-0 items-center gap-2 rounded-[13px] border border-white/10 bg-white/[.035] px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold text-bone">{battle.prompt}</p>
            <p className="mt-0.5 truncate text-[9px] font-bold uppercase tracking-[.1em] text-[#cb9973]">
              Round {battle.roundNumber ?? 1} · {submissionCount}/{playerCount} submissions locked
            </p>
          </div>
          <button className="min-h-11 rounded-lg border border-white/20 px-3 text-xs font-semibold text-bone" aria-pressed={focusMode} onClick={onFocusToggle} type="button">{focusMode ? "Exit" : "Focus"}</button>
          {battle.isWager ? <span className="rounded-[9px] border border-[#eab183]/25 bg-[#eab183]/10 px-2 py-1.5 text-[9px] font-black uppercase text-[#eab183]">{formatSol((battle.entryFeeLamports ?? 0) * battle.maxPlayers)} SOL pot</span> : null}
        </div>
      </div>
    </header>
  );
}
