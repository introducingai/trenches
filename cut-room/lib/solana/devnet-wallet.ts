"use client";

import { Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { injectedSolanaWallet } from "./wallet-provider";

const DEVNET_RPC = process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com";
const PLAYER_WALLET_KEY = "meme-surgery:devnet-player-wallet:v1";
export const DEVNET_WALLET_EVENT = "meme-surgery:devnet-wallet";

function provider() {
  const wallet = injectedSolanaWallet();
  if (!wallet?.signTransaction) throw new Error("Phantom wallet is required for this devnet room.");
  return wallet;
}

function secretKeyName(battleId: string) {
  return `meme-surgery:devnet-escrow:${battleId}`;
}

function keypairFromStorage(key: string) {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[]));
  } catch {
    window.localStorage.removeItem(key);
    return null;
  }
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return window.btoa(binary);
}

export function storedDevnetPlayerWallet() {
  return keypairFromStorage(PLAYER_WALLET_KEY);
}

export function getOrCreateDevnetPlayerWallet() {
  const stored = storedDevnetPlayerWallet();
  if (stored) return stored;
  const keypair = Keypair.generate();
  window.localStorage.setItem(PLAYER_WALLET_KEY, JSON.stringify(Array.from(keypair.secretKey)));
  window.dispatchEvent(new Event(DEVNET_WALLET_EVENT));
  return keypair;
}

export function devnetPlayerWalletAddress() {
  return getOrCreateDevnetPlayerWallet().publicKey.toBase58();
}

export function createDevnetEscrow() {
  const keypair = Keypair.generate();
  return { address: keypair.publicKey.toBase58(), secretKey: Array.from(keypair.secretKey) };
}

export function saveDevnetEscrowSecret(battleId: string, secretKey: number[]) {
  window.localStorage.setItem(secretKeyName(battleId), JSON.stringify(secretKey));
}

export function hasDevnetEscrowSecret(battleId: string) {
  if (typeof window === "undefined") return false;
  return Boolean(window.localStorage.getItem(secretKeyName(battleId)));
}

export async function connectDevnetWallet() {
  const response = await provider().connect();
  const publicKey = response.publicKey ?? provider().publicKey;
  if (!publicKey) throw new Error("The wallet did not return a public address.");
  return publicKey.toBase58();
}

export async function devnetBalance(walletAddress: string) {
  return new Connection(DEVNET_RPC, "confirmed").getBalance(new PublicKey(walletAddress));
}

export async function devnetNetworkStatus() {
  const connection = new Connection(DEVNET_RPC, "confirmed");
  const [version, slot] = await Promise.all([connection.getVersion(), connection.getSlot("confirmed")]);
  return { cluster: "devnet", health: "ok", slot, version: version["solana-core"] };
}

export async function requestDevnetAirdrop(walletAddress: string, lamports = 1_000_000_000) {
  const connection = new Connection(DEVNET_RPC, "confirmed");
  const signature = await connection.requestAirdrop(new PublicKey(walletAddress), lamports);
  await connection.confirmTransaction(signature, "confirmed");
  return signature;
}

export async function requestPlayerDevnetAirdrop(lamports = 1_000_000_000) {
  const wallet = getOrCreateDevnetPlayerWallet();
  const signature = await requestDevnetAirdrop(wallet.publicKey.toBase58(), lamports);
  window.dispatchEvent(new Event(DEVNET_WALLET_EVENT));
  return signature;
}

export async function fundDevnetEscrowFromPlayerWallet(escrowAddress: string, lamports: number) {
  const wallet = getOrCreateDevnetPlayerWallet();
  const connection = new Connection(DEVNET_RPC, "confirmed");
  const transaction = new Transaction().add(SystemProgram.transfer({
    fromPubkey: wallet.publicKey,
    toPubkey: new PublicKey(escrowAddress),
    lamports,
  }));
  const block = await connection.getLatestBlockhash("confirmed");
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = block.blockhash;
  transaction.sign(wallet);
  const raw = transaction.serialize();
  const signature = await connection.sendRawTransaction(raw);
  await connection.confirmTransaction({ ...block, signature }, "confirmed");
  window.dispatchEvent(new Event(DEVNET_WALLET_EVENT));
  return { rawTransaction: bytesToBase64(raw), signature, walletAddress: wallet.publicKey.toBase58() };
}

export async function fundDevnetEscrow(escrowAddress: string, lamports: number) {
  const wallet = provider();
  const response = await wallet.connect();
  const publicKey = response.publicKey ?? wallet.publicKey;
  if (!publicKey || !wallet.signTransaction) throw new Error("Phantom did not expose transaction signing.");
  const connection = new Connection(DEVNET_RPC, "confirmed");
  const transaction = new Transaction().add(SystemProgram.transfer({
    fromPubkey: publicKey,
    toPubkey: new PublicKey(escrowAddress),
    lamports,
  }));
  transaction.feePayer = publicKey;
  transaction.recentBlockhash = (await connection.getLatestBlockhash("confirmed")).blockhash;
  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());
  await connection.confirmTransaction(signature, "confirmed");
  return { signature, walletAddress: publicKey.toBase58() };
}

export async function settleDevnetEscrow(battleId: string, payouts: Array<{ walletAddress: string; amountLamports: number }>) {
  const raw = window.localStorage.getItem(secretKeyName(battleId));
  if (!raw) throw new Error("Settle from the host browser that created this room.");
  const escrow = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[]));
  const transaction = new Transaction();
  payouts.forEach((payout) => transaction.add(SystemProgram.transfer({
    fromPubkey: escrow.publicKey,
    toPubkey: new PublicKey(payout.walletAddress),
    lamports: payout.amountLamports,
  })));
  const connection = new Connection(DEVNET_RPC, "confirmed");
  const block = await connection.getLatestBlockhash("confirmed");
  transaction.feePayer = escrow.publicKey;
  transaction.recentBlockhash = block.blockhash;
  transaction.sign(escrow);
  const rawTransaction = transaction.serialize();
  const signature = await connection.sendRawTransaction(rawTransaction);
  await connection.confirmTransaction({ ...block, signature }, "confirmed");
  return { rawTransaction: bytesToBase64(rawTransaction), signature };
}

export const DEVNET_EXPLORER = "https://explorer.solana.com";
