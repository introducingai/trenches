"use client";

import type { PublicKey, Transaction } from "@solana/web3.js";

export type SolanaWalletProvider = {
  connect: () => Promise<{ publicKey?: PublicKey }>;
  disconnect?: () => Promise<void>;
  publicKey?: PublicKey;
  signTransaction?: (transaction: Transaction) => Promise<Transaction>;
};

declare global {
  interface Window {
    phantom?: { solana?: SolanaWalletProvider };
    solana?: SolanaWalletProvider;
  }
}

export function injectedSolanaWallet() {
  return window.phantom?.solana ?? window.solana;
}
