"use client";

import { useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { PopupDialog } from "@/components/ui/popup-dialog";
import { rematchBattle, runBattleTestAction, updateBattleTestSettings } from "@/lib/game/service";
import type { BattleBundle, GuestUser } from "@/lib/game/types";

export function TestControls({ bundle, onChanged, onClose, user }: { bundle: BattleBundle; onChanged: () => Promise<void>; onClose: () => void; user: GuestUser }) {
  const battle = bundle.battle;
  const [durationSeconds, setDurationSeconds] = useState(battle.durationSeconds);
  const [votingSeconds, setVotingSeconds] = useState(battle.votingSeconds ?? 90);
  const [minimumPlayers, setMinimumPlayers] = useState(battle.minimumPlayers ?? 2);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const voterCount = new Set(bundle.votes.map((vote) => vote.voterId)).size;

  async function run(label: string, work: () => Promise<unknown>, closeAfter = false) {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      await onChanged();
      setMessage(`${label} applied.`);
      if (closeAfter) onClose();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Test action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(`${window.location.origin}/battle/${battle.roomCode}`);
    setMessage("Invite link copied. Open it on the second device.");
  }

  return (
    <PopupDialog label="Test controls" className="open:flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-5" onDismiss={onClose}>
      <section className="max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] border border-white/15 bg-[#27251f] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_30px_100px_rgba(0,0,0,.65)] sm:rounded-[28px] sm:p-6">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Host only</p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-[-.04em] text-[#fff7e8]">Test controls</h2>
            <p className="mt-2 text-xs leading-relaxed text-white/45">Shared state for laptop + phone testing. These controls are not part of the final player UI.</p>
          </div>
          <button aria-label="Close test controls" className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 text-xl text-white/60" onClick={onClose} type="button">×</button>
        </header>

        <div className="mb-4 grid grid-cols-4 gap-2">
          {[
            ["Phase", battle.status],
            ["Players", String(bundle.players.length)],
            ["Memes", String(bundle.submissions.length)],
            ["Ballots", String(voterCount)],
          ].map(([label, value]) => (
            <div className="rounded-[14px] border border-white/10 bg-white/[.035] p-2.5 text-center" key={label}>
              <p className="truncate text-[8px] font-black uppercase tracking-[.12em] text-white/35">{label}</p>
              <p className="mt-1 truncate text-sm font-black uppercase text-[#fff7e8]">{value}</p>
            </div>
          ))}
        </div>

        <section className="rounded-[20px] border border-white/10 bg-black/20 p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div><p className="text-xs font-black uppercase text-[#e1c5a5]">Room setup</p><p className="mt-1 text-[10px] text-white/35">Editable while the room is waiting</p></div>
            <button className="rounded-xl border border-[#cb9973]/40 bg-[#cb9973]/10 px-3 py-2 text-[10px] font-black uppercase text-[#e1c5a5]" onClick={copyInvite} type="button">Copy invite</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-[10px] font-black uppercase tracking-[.1em] text-white/45">Start with
              <select className="machine-input mt-1.5" onChange={(event) => setMinimumPlayers(Number(event.target.value))} value={minimumPlayers}>
                <option value={2}>2 players</option><option value={3}>3 players</option><option value={4}>4 players</option>
              </select>
            </label>
            <label className="text-[10px] font-black uppercase tracking-[.1em] text-white/45">Make time
              <select className="machine-input mt-1.5" onChange={(event) => setDurationSeconds(Number(event.target.value))} value={durationSeconds}>
                <option value={60}>1 minute</option><option value={180}>3 minutes</option><option value={300}>5 minutes</option>
              </select>
            </label>
            <label className="text-[10px] font-black uppercase tracking-[.1em] text-white/45">Vote time
              <select className="machine-input mt-1.5" onChange={(event) => setVotingSeconds(Number(event.target.value))} value={votingSeconds}>
                <option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={90}>90 seconds</option>
              </select>
            </label>
          </div>
          <ArcadeButton className="mt-4 w-full" disabled={busy || battle.status !== "waiting"} onClick={() => run("Settings", () => updateBattleTestSettings(battle.id, user, { durationSeconds, minimumPlayers, votingSeconds, maxPlayers: 4, testMode: true }))} type="button" variant="secondary">Save test settings</ArcadeButton>
        </section>

        <section className="mt-4 rounded-[20px] border border-white/10 bg-black/20 p-4">
          <p className="mb-3 text-xs font-black uppercase text-[#e1c5a5]">Safe phase controls</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <ArcadeButton disabled={busy || !["creating", "mutation_revealed"].includes(battle.status)} onClick={() => run("Timer", () => runBattleTestAction(battle.id, user, "extend"))} type="button" variant="quiet">+ 2 minutes</ArcadeButton>
            <ArcadeButton disabled={busy || !["countdown", "creating", "mutation_revealed"].includes(battle.status)} onClick={() => run("Creation closed", () => runBattleTestAction(battle.id, user, "end"), true)} type="button" variant="secondary">End make phase</ArcadeButton>
            <ArcadeButton disabled={busy || battle.status !== "voting"} onClick={() => run("Voting closed", () => runBattleTestAction(battle.id, user, "end-voting"), true)} type="button">End voting</ArcadeButton>
            <ArcadeButton disabled={busy || battle.status !== "finished"} onClick={() => run("Next round", () => rematchBattle(battle.id), true)} type="button" variant="quiet">Next round</ArcadeButton>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-white/35">Controls follow the real state machine. Incompatible phase jumps and stale-result resets are blocked.</p>
        </section>

        <div className="mt-4 rounded-[16px] border border-[#eab183]/20 bg-[#eab183]/5 p-3 text-[11px] leading-relaxed text-white/60">
          Two-player test ballots use one Gold vote per player. Three players use Gold + Silver. Four players use the full Gold + Silver + Bronze ballot.
        </div>
        {message ? <p className="mt-3 rounded-[14px] border border-white/10 bg-white/[.04] p-3 text-xs text-white/70">{message}</p> : null}
      </section>
    </PopupDialog>
  );
}
