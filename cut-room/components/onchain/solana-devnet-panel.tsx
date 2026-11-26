"use client";

import { useCallback, useEffect, useState } from "react";
import { ArcadeButton, ArcadeLink } from "@/components/ui/arcade-button";
import { formatSol, LAMPORTS_PER_SOL } from "@/lib/game/economy";
import { DEVNET_EXPLORER, devnetBalance, devnetNetworkStatus, devnetPlayerWalletAddress, requestPlayerDevnetAirdrop } from "@/lib/solana/devnet-wallet";

type NetworkStatus = { cluster: string; health: string; slot: number; version: string };

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-6)}`;
}

export function SolanaDevnetPanel() {
  const [network, setNetwork] = useState<NetworkStatus | null>(null);
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const walletAddress = devnetPlayerWalletAddress();
    setAddress(walletAddress);
    const [nextNetwork, nextBalance] = await Promise.all([
      devnetNetworkStatus(),
      devnetBalance(walletAddress),
    ]);
    setNetwork(nextNetwork);
    setBalance(nextBalance);
  }, []);

  useEffect(() => {
    setBusy(true);
    void refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Devnet is temporarily unavailable.")).finally(() => setBusy(false));
  }, [refresh]);

  async function airdrop() {
    setBusy(true);
    setError(null);
    try {
      await requestPlayerDevnetAirdrop(LAMPORTS_PER_SOL);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The devnet faucet is busy.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <section className="site-shell relative rounded-[28px] border border-[#eab183]/25 bg-[#27251f] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Native test wallet</p><h2 className="mt-3 text-3xl font-black uppercase tracking-[-.04em] text-bone">Ready in this browser.</h2></div>
          <span className="rounded-full border border-monitor/40 bg-monitor/10 px-3 py-2 text-[9px] font-black uppercase tracking-[.14em] text-monitor">Devnet only</span>
        </div>
        <button className="mt-5 w-full rounded-[18px] border border-white/10 bg-black/20 p-4 text-left" disabled={!address} onClick={() => void copy()} type="button">
          <span className="block text-[9px] font-black uppercase tracking-[.14em] text-white/35">{copied ? "Address copied" : "Click to copy and fund"}</span>
          <span className="mt-2 block truncate font-mono text-sm font-black text-bone">{address ? shortAddress(address) : "Generating…"}</span>
          <span className="mt-2 block text-3xl font-black text-[#eab183]">{balance === null ? "—" : `${formatSol(balance, 4)} SOL`}</span>
        </button>
        <div className="mt-4 flex flex-wrap gap-2">
          <ArcadeButton disabled={busy} onClick={() => void airdrop()} type="button">Get 1 dev SOL</ArcadeButton>
          <ArcadeButton disabled={busy} onClick={() => void refresh()} type="button" variant="quiet">Refresh</ArcadeButton>
          <a className="inline-flex items-center px-2 text-[10px] font-black uppercase text-[#e1c5a5] underline underline-offset-4" href="https://faucet.solana.com/" rel="noreferrer" target="_blank">External faucet ↗</a>
        </div>
        <p className="mt-4 text-[10px] leading-relaxed text-white/35">The key is generated locally and never leaves this browser. It holds test SOL only; deleting browser storage deletes the wallet.</p>
      </section>

      <section className="site-shell relative rounded-[28px] border border-[#cb9973]/30 bg-[#302c26] p-6 sm:p-7">
        <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#e1c5a5]">How to test the wager loop</p>
        <h2 className="mt-3 text-3xl font-black uppercase tracking-[-.04em] text-bone">Fund. Play. Settle.</h2>
        <ol className="mt-5 space-y-3 text-sm text-muted">
          <li className="rounded-[16px] border border-white/10 bg-white/[.035] p-4"><strong className="text-[#eab183]">01</strong> Get dev SOL in each player browser.</li>
          <li className="rounded-[16px] border border-white/10 bg-white/[.035] p-4"><strong className="text-[#eab183]">02</strong> Create or join a Devnet PvP room and lock the entry.</li>
          <li className="rounded-[16px] border border-white/10 bg-white/[.035] p-4"><strong className="text-[#eab183]">03</strong> Submit, vote, then let the host settle the visible payout ledger.</li>
        </ol>
        <div className="mt-5 flex flex-wrap gap-3">
          <ArcadeLink href="/create">Create wager room</ArcadeLink>
          {address ? <a className="inline-flex items-center text-xs font-black uppercase text-[#e1c5a5] underline underline-offset-4" href={`${DEVNET_EXPLORER}/address/${address}?cluster=devnet`} rel="noreferrer" target="_blank">View wallet ↗</a> : null}
        </div>
        {network ? <p className="mt-5 text-[10px] uppercase tracking-[.14em] text-white/35">RPC live · slot {network.slot.toLocaleString()} · core {network.version}</p> : null}
        {error ? <p className="mt-4 rounded-xl border border-alert/35 bg-alert/10 p-3 text-xs text-alert">{error} The public devnet endpoint may be rate-limited; the external faucet can still fund the copied address.</p> : null}
      </section>
    </div>
  );
}
