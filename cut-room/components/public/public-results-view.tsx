"use client";

import { residentInfo } from "@/lib/game/resident";
import { useEffect, useState } from "react";
import { ArcadeButton, ArcadeLink } from "@/components/ui/arcade-button";
import { calculateRanking, hasScoredResult } from "@/lib/game/ranking";
import { DEVNET_FEE_RESERVE_LAMPORTS, formatSol, settlementPlan } from "@/lib/game/economy";
import { recordDevnetSettlement } from "@/lib/game/service";
import { DEVNET_EXPLORER, hasDevnetEscrowSecret, settleDevnetEscrow } from "@/lib/solana/devnet-wallet";
import type { BattleBundle } from "@/lib/game/types";

function displayName(name: string | undefined, userId: string) {
  const base = name ?? "Anonymous";
  return userId.startsWith("fake:") ? `${base} [FAKE]` : base;
}

function scoreKey(entry: ReturnType<typeof calculateRanking>[number]) {
  return `${entry.points}:${entry.medals.gold}:${entry.medals.silver}:${entry.medals.bronze}`;
}

export function PublicResultsView({
  bundle,
  busy,
  isHost,
  onChanged,
  onRematch,
}: {
  bundle: BattleBundle;
  busy: boolean;
  isHost: boolean;
  onChanged: () => Promise<void>;
  onRematch: () => Promise<void>;
}) {
  const [copied, setCopied] = useState(false);
  const [settling, setSettling] = useState(false);
  const [settlementError, setSettlementError] = useState<string | null>(null);
  const [canSettleFromBrowser, setCanSettleFromBrowser] = useState(false);
  const ranking = calculateRanking(bundle);
  const scored = hasScoredResult(bundle);
  const leadingKey = scored && ranking[0] ? scoreKey(ranking[0]) : null;
  const leaders = leadingKey ? ranking.filter((entry) => scoreKey(entry) === leadingKey) : [];
  const tied = !bundle.battle.isWager && leaders.length > 1;
  const winner = scored && !tied ? ranking[0] : undefined;
  const ballotCount = new Set(bundle.votes.map((vote) => vote.voterId)).size;
  const lockedAt = typeof bundle.battle.resultPayload?.lockedAt === "string" ? bundle.battle.resultPayload.lockedAt : bundle.battle.finishedAt;
  const commitment = typeof bundle.battle.resultPayload?.commitment === "string" ? bundle.battle.resultPayload.commitment : null;
  const seriesChampion = bundle.players.find((player) => player.userId === bundle.series?.championUserId);
  const economy = settlementPlan(bundle, ranking);
  const { recipients } = economy;
  const readyToSettle = recipients.length > 0 && recipients.every((recipient) => recipient.walletAddress);
  const payoutLabel = economy.mode === "refund"
    ? "no placed entries · stakes refunded"
    : economy.payouts.length === 1 ? "winner takes the pot" : economy.payouts.length === 2 ? "70/30 duel" : "60/30/10 podium";

  useEffect(() => {
    setCanSettleFromBrowser(hasDevnetEscrowSecret(bundle.battle.id));
  }, [bundle.battle.id]);

  async function share() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function settle() {
    if (!readyToSettle) return;
    setSettling(true);
    setSettlementError(null);
    try {
      const transfers = recipients.map((recipient) => ({ walletAddress: recipient.walletAddress!, amountLamports: recipient.amountLamports }));
      const hostWallet = (bundle.stakes ?? []).find((stake) => stake.userId === bundle.battle.hostUserId)?.walletAddress;
      if (economy.mode === "payout" && hostWallet && economy.rakeLamports > DEVNET_FEE_RESERVE_LAMPORTS) {
        transfers.push({ walletAddress: hostWallet, amountLamports: economy.rakeLamports - DEVNET_FEE_RESERVE_LAMPORTS });
      }
      const settled = await settleDevnetEscrow(bundle.battle.id, transfers);
      await recordDevnetSettlement(bundle.battle, settled.signature, settled.rawTransaction);
      await onChanged();
    } catch (cause) {
      setSettlementError(cause instanceof Error ? cause.message : "Devnet settlement failed.");
    } finally {
      setSettling(false);
    }
  }

  return (
    <div className="pb-10">
      <section className="site-shell relative mb-4 overflow-hidden rounded-[30px] border border-[#cb9973]/35 bg-[#302c26] p-6 text-center sm:p-9">
        <span className="absolute left-6 top-5 rotate-[-8deg] text-4xl">{tied ? "🤝" : "🏆"}</span>
        <p className="mb-3 text-[10px] font-black uppercase tracking-[0.18em] text-[#eab183]">Final result · round locked</p>
        <h2 className="text-4xl font-black uppercase leading-none tracking-[-0.05em] text-bone sm:text-6xl">
          {tied ? "It's a draw." : winner?.player?.displayName ?? "No winner"}
        </h2>
        <p className="mt-3 text-sm text-muted">{tied ? `${leaders.length} memes tied at ${leaders[0]?.points ?? 0} points · no sole prize granted` : winner ? `${winner.points} points · winner badge granted` : "Not enough scored submissions."}</p>
        <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-2">
          <div className="rounded-[14px] border border-white/10 bg-black/20 p-3"><p className="text-xl font-black text-bone">{bundle.submissions.length}</p><p className="mt-1 text-[8px] font-black uppercase tracking-[.12em] text-white/35">Finalists</p></div>
          <div className="rounded-[14px] border border-white/10 bg-black/20 p-3"><p className="text-xl font-black text-bone">{ballotCount}</p><p className="mt-1 text-[8px] font-black uppercase tracking-[.12em] text-white/35">Ballots</p></div>
          <div className="rounded-[14px] border border-white/10 bg-black/20 p-3"><p className="text-xl font-black text-bone">{bundle.votes.length}</p><p className="mt-1 text-[8px] font-black uppercase tracking-[.12em] text-white/35">Medals</p></div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ArcadeButton onClick={share} type="button" variant="secondary">{copied ? "Copied" : "Share"}</ArcadeButton>
          {bundle.battle.isWager ? <ArcadeLink href="/create">New funded room</ArcadeLink> : isHost ? <ArcadeButton disabled={busy} onClick={() => void onRematch()} type="button">{busy ? "Preparing..." : seriesChampion ? "Start new series" : "Next round"}</ArcadeButton> : <span className="rounded-xl border border-white/10 px-4 py-3 text-xs font-black uppercase text-white/45">Waiting for host</span>}
          <ArcadeLink href="/archive" variant="quiet">Archive</ArcadeLink>
        </div>
      </section>
      {bundle.battle.isWager ? (
        <section className="site-shell relative mb-4 rounded-[24px] border border-[#eab183]/30 bg-[#27251f] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-[10px] font-black uppercase tracking-[.18em] text-[#eab183]">Devnet settlement ledger</p><h3 className="mt-2 text-3xl font-black uppercase text-bone">{formatSol(economy.grossLamports)} SOL pot</h3><p className="mt-2 text-xs text-white/45">{economy.mode === "refund" ? payoutLabel : `5% creator treasury · ${payoutLabel}`} · test SOL only</p></div>
            <span className="rounded-full border border-[#eab183]/35 bg-[#eab183]/10 px-3 py-2 text-[9px] font-black uppercase text-[#eab183]">{bundle.settlement ? "Settled" : "Pending"}</span>
          </div>
          <div className={`mt-5 grid gap-2 ${recipients.length === 1 ? "" : recipients.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {recipients.map((recipient) => (
              <div className="rounded-[16px] border border-white/10 bg-white/[.035] p-4" key={recipient.position}>
                <p className="text-[9px] font-black uppercase tracking-[.14em] text-white/35">#{recipient.position}</p>
                <p className="mt-1 truncate text-sm font-black uppercase text-bone">{recipient.displayName}</p>
                <p className="mt-2 text-xl font-black text-[#eab183]">{formatSol(recipient.amountLamports)} SOL</p>
                <p className="mt-1 truncate text-[9px] text-white/35">{recipient.walletAddress ?? "Missing funded wallet"}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {bundle.settlement ? <a className="text-xs font-black uppercase text-[#e1c5a5] underline" href={`${DEVNET_EXPLORER}/tx/${bundle.settlement.txSignature}?cluster=devnet`} rel="noreferrer" target="_blank">View settlement ↗</a> : isHost ? <ArcadeButton disabled={settling || !readyToSettle || !canSettleFromBrowser} onClick={() => void settle()} type="button">{settling ? "Settling onchain…" : "Settle devnet pot"}</ArcadeButton> : <p className="text-xs text-white/45">Waiting for the host to settle.</p>}
            <p className="text-[10px] text-white/35">{economy.mode === "refund" ? "No creator treasury on a refund. Each refund keeps back a share of the network fee." : `Creator treasury: ${formatSol(economy.rakeLamports)} SOL, minus the network fee reserve.`}</p>
          </div>
          {!canSettleFromBrowser && isHost && !bundle.settlement ? <p className="mt-3 rounded-xl border border-gold/35 bg-gold/10 p-3 text-xs text-gold">This browser does not hold the room escrow key. Settle from the browser that created it.</p> : null}
          {settlementError ? <p className="mt-3 rounded-xl border border-alert/40 bg-alert/10 p-3 text-xs text-alert">{settlementError}</p> : null}
          <p className="mt-4 border-t border-white/10 pt-4 text-[10px] leading-relaxed text-white/35">Stress-test boundary: each browser confirms its transfer on devnet; the server checks the exact signed transfer and uses an RPC receipt when the public endpoint is reachable. Custody still uses a host-browser key and judging still uses participant ballots.</p>
        </section>
      ) : null}
      <section className="site-shell relative mb-4 rounded-[22px] border border-[#cb9973]/25 bg-[#302c26] p-5">
        <div className="flex items-end justify-between gap-4">
          <div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#eab183]">First to {bundle.series?.targetWins ?? 2}</p><h3 className="mt-1 text-2xl font-black uppercase text-bone">{seriesChampion ? `${seriesChampion.displayName} wins the series` : `Round ${bundle.battle.roundNumber ?? 1} complete`}</h3></div>
          <span className="text-xs font-black uppercase tracking-[.14em] text-white/35">{bundle.series?.roundsPlayed ?? 1} played</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {(bundle.series?.scores ?? bundle.players.map((player) => ({ displayName: player.displayName, userId: player.userId, wins: 0 }))).map((score) => (
            <div className="flex items-center justify-between rounded-[14px] border border-white/10 bg-black/20 px-4 py-3" key={score.userId}>
              <span className="text-sm font-black uppercase text-bone">{score.displayName}</span>
              <span className="rounded-full bg-[#eab183]/10 px-3 py-1 text-sm font-black text-[#eab183]">{score.wins} win{score.wins === 1 ? "" : "s"}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="site-shell relative mb-4 rounded-[22px] border border-[#eab183]/20 bg-[#27251f] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#eab183]">Backend round record</p><p className="mt-1 text-xs text-white/45">Stored {lockedAt ? new Date(lockedAt).toLocaleString() : "at finish"} · blockchain anchoring deferred</p></div>
          <span className="rounded-full border border-[#cb9973]/30 bg-[#cb9973]/10 px-3 py-1.5 font-mono text-[9px] uppercase text-[#e1c5a5]">{commitment ? `sha256 ${commitment.slice(0, 10)}…` : "snapshot stored"}</span>
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ranking.map((entry, index) => (
          <article className="site-shell relative rounded-[22px] border border-white/10 bg-[#27251f] p-3" key={entry.submission.id}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-black uppercase text-bone">{tied && scoreKey(entry) === leadingKey ? "T1" : `#${index + 1}`} {displayName(entry.player?.displayName, entry.submission.userId)} {entry.player?.resident && <small>· {residentInfo(entry.player.resident)?.label}</small>}</p>
              <span className="rounded-full bg-[#cb9973]/15 px-2.5 py-1 text-xs font-black text-[#e1c5a5]">{entry.points} pts</span>
            </div>
            <img alt={`Rank ${index + 1}`} className="aspect-square w-full rounded-[16px] border border-white/10 bg-[#fff7e8] object-contain" src={entry.submission.imageUrl} />
            <p className="mt-3 text-xs uppercase tracking-[0.16em] text-muted">
              Gold {entry.medals.gold} / Silver {entry.medals.silver} / Bronze {entry.medals.bronze}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
