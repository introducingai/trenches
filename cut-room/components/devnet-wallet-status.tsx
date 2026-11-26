"use client";

import { useCallback, useEffect, useState } from "react";
import { formatSol } from "@/lib/game/economy";
import { DEVNET_WALLET_EVENT, devnetBalance, devnetPlayerWalletAddress } from "@/lib/solana/devnet-wallet";

function short(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function DevnetWalletStatus({ compact = false }: { compact?: boolean }) {
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async () => {
    const nextAddress = devnetPlayerWalletAddress();
    setAddress(nextAddress);
    try {
      setBalance(await devnetBalance(nextAddress));
    } catch {
      setBalance(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onRefresh = () => void refresh();
    window.addEventListener(DEVNET_WALLET_EVENT, onRefresh);
    window.addEventListener("focus", onRefresh);
    return () => {
      window.removeEventListener(DEVNET_WALLET_EVENT, onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, [refresh]);

  async function copy() {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button
      aria-label="Copy the browser's Solana devnet wallet address"
      className="flex min-w-0 items-center gap-2 rounded-[12px] border border-[#eab183]/25 bg-[#eab183]/[.07] px-2.5 py-2 text-left transition hover:border-[#eab183]/55"
      onClick={() => void copy()}
      title={address || "Creating devnet wallet"}
      type="button"
    >
      <span className="size-2 shrink-0 rounded-full bg-[#eab183] shadow-[0_0_12px_rgba(234,177,131,.4)]" />
      <span className="min-w-0">
        <span className="block text-[8px] font-black uppercase tracking-[.12em] text-[#eab183]">{copied ? "Copied" : "Dev wallet"}</span>
        <span className="block truncate text-[9px] font-black text-bone">{address ? short(address) : "Creating…"}{!compact && balance !== null ? ` · ${formatSol(balance, 3)} SOL` : ""}</span>
      </span>
    </button>
  );
}
