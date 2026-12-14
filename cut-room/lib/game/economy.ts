import type { BattleBundle, RankedSubmission } from "./types";

export const LAMPORTS_PER_SOL = 1_000_000_000;
export const DEVNET_RAKE_BPS = 500;
export const DEVNET_FEE_RESERVE_LAMPORTS = 10_000;
export const PODIUM_PAYOUT_BPS = [6000, 3000, 1000] as const;

export function payoutBpsForPlayers(fundedPlayers: number) {
  if (fundedPlayers <= 1) return [10_000];
  if (fundedPlayers === 2) return [7_000, 3_000];
  return [...PODIUM_PAYOUT_BPS];
}

export function formatSol(lamports: number, digits = 3) {
  return (lamports / LAMPORTS_PER_SOL).toLocaleString(undefined, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}

export function calculateRoomEconomy(entryFeeLamports: number, fundedPlayers: number, rakeBps = DEVNET_RAKE_BPS) {
  const grossLamports = Math.max(0, Math.floor(entryFeeLamports)) * Math.max(0, Math.floor(fundedPlayers));
  const rakeLamports = Math.floor((grossLamports * Math.max(0, Math.min(10_000, rakeBps))) / 10_000);
  const distributableLamports = grossLamports - rakeLamports;
  const payouts = payoutBpsForPlayers(fundedPlayers).map((bps) => Math.floor((distributableLamports * bps) / 10_000));
  payouts[0] += distributableLamports - payouts.reduce((sum, value) => sum + value, 0);
  return { grossLamports, rakeLamports, distributableLamports, payouts };
}

export function settlementRecipients(bundle: BattleBundle, ranking: RankedSubmission[]) {
  const stakes = bundle.stakes ?? [];
  const economy = calculateRoomEconomy(bundle.battle.entryFeeLamports ?? 0, stakes.length, bundle.battle.rakeBps ?? 0);
  return ranking.slice(0, economy.payouts.length).map((entry, index) => ({
    position: index + 1,
    userId: entry.submission.userId,
    displayName: entry.player?.displayName ?? "Anonymous",
    walletAddress: stakes.find((stake) => stake.userId === entry.submission.userId)?.walletAddress ?? null,
    amountLamports: economy.payouts[index] ?? 0,
  }));
}
