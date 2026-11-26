"use client";

import { useCallback, useEffect, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { DEVNET_FEE_RESERVE_LAMPORTS, formatSol, LAMPORTS_PER_SOL } from "@/lib/game/economy";
import { recordDevnetStake } from "@/lib/game/service";
import type { BattleBundle } from "@/lib/game/types";
import { DEVNET_EXPLORER, devnetBalance, devnetPlayerWalletAddress, fundDevnetEscrowFromPlayerWallet, requestPlayerDevnetAirdrop } from "@/lib/solana/devnet-wallet";

function short(value: string) {
  return `${value.slice(0, 5)}…${value.slice(-5)}`;
}

export function DevnetWalletPanel({ bundle, onChanged, userId }: { bundle: BattleBundle; onChanged: () => Promise<void>; userId?: string }) {
  const [wallet, setWallet] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const stake = (bundle.stakes ?? []).find((item) => item.userId === userId);

  const refresh = useCallback(async () => {
    const address = devnetPlayerWalletAddress();
    setWallet(address);
    try { setBalance(await devnetBalance(address)); } catch { setBalance(null); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function airdrop() {
    setBusy(true);
    setError(null);
    try {
      await requestPlayerDevnetAirdrop(LAMPORTS_PER_SOL);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The devnet faucet is busy. Try again or use faucet.solana.com.");
    } finally {
      setBusy(false);
    }
  }

  async function fund() {
    if (!bundle.battle.escrowAddress || !bundle.battle.entryFeeLamports) return;
    setBusy(true);
    setError(null);
    try {
      const funded = await fundDevnetEscrowFromPlayerWallet(bundle.battle.escrowAddress, bundle.battle.entryFeeLamports);
      setWallet(funded.walletAddress);
      await recordDevnetStake(bundle.battle, funded.walletAddress, funded.signature, funded.rawTransaction);
      setBalance(await devnetBalance(funded.walletAddress));
      await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not lock the devnet stake.");
    } finally {
      setBusy(false);
    }
  }

  async function copyWallet() {
    if (!wallet) return;
    await navigator.clipboard.writeText(wallet);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <section className="site-shell relative rounded-[24px] border border-[#eab183]/30 bg-[#27251f] p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[10px] font-black uppercase tracking-[.18em] text-[#eab183]">Browser devnet wallet</p><p className="mt-2 text-3xl font-black text-bone">{formatSol(bundle.battle.entryFeeLamports ?? 0)} SOL</p></div>
        <span className="rounded-full border border-[#eab183]/35 bg-[#eab183]/10 px-3 py-1.5 text-[9px] font-black uppercase text-[#eab183]">Test SOL</span>
      </div>
      {stake ? (
        <div className="mt-4 rounded-[16px] border border-[#eab183]/35 bg-[#eab183]/[.06] p-4">
          <p className="text-xs font-black uppercase text-[#eab183]">Stake confirmed ✓</p>
          <p className="mt-1 text-xs text-white/45">Wallet {short(stake.walletAddress)}</p>
          <a className="mt-3 inline-flex text-[10px] font-black uppercase text-[#e1c5a5] underline" href={`${DEVNET_EXPLORER}/tx/${stake.txSignature}?cluster=devnet`} rel="noreferrer" target="_blank">View deposit ↗</a>
        </div>
      ) : userId ? (
        <div className="mt-4 space-y-3">
          {wallet ? <button className="w-full rounded-[14px] border border-white/10 bg-black/20 p-3 text-left" onClick={() => void copyWallet()} type="button"><span className="block text-[9px] font-black uppercase tracking-[.14em] text-white/35">{copied ? "Address copied" : "Your auto-generated devnet address"}</span><span className="mt-1 block truncate text-xs font-black text-bone">{short(wallet)} · {balance === null ? "RPC unavailable" : `${formatSol(balance, 4)} SOL`}</span></button> : null}
          <div className="flex flex-wrap gap-2">
            <ArcadeButton disabled={busy} onClick={() => void refresh()} type="button" variant="secondary">Refresh balance</ArcadeButton>
            {wallet ? <ArcadeButton disabled={busy} onClick={() => void airdrop()} type="button" variant="quiet">Get 1 dev SOL</ArcadeButton> : null}
          </div>
          {wallet ? <ArcadeButton className="w-full" disabled={busy || (balance !== null && balance < (bundle.battle.entryFeeLamports ?? 0) + DEVNET_FEE_RESERVE_LAMPORTS)} onClick={() => void fund()} type="button">{busy ? "Confirming onchain…" : `Lock ${formatSol(bundle.battle.entryFeeLamports ?? 0)} dev SOL`}</ArcadeButton> : null}
          <p className="text-[10px] leading-relaxed text-white/35">This test-only key lives in this browser. Fund it with the button or copy the address into a devnet faucet, then lock the entry into the room vault.</p>
          {wallet ? <a className="inline-flex text-[10px] font-black uppercase text-[#e1c5a5] underline underline-offset-4" href="https://faucet.solana.com/" rel="noreferrer" target="_blank">Open Solana devnet faucet ↗</a> : null}
        </div>
      ) : <p className="mt-4 text-xs text-white/45">Join this room before connecting a wallet.</p>}
      {error ? <p className="mt-3 rounded-xl border border-alert/40 bg-alert/10 p-3 text-xs text-alert">{error}</p> : null}
    </section>
  );
}
