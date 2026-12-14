import { hasScoredResult } from "./ranking";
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

export function calculateRoomEconomy(entryFeeLamports: number, fundedPlayers: number, rakeBps = DEVNET_RAKE_BPS, placedEntries = fundedPlayers) {
  const grossLamports = Math.max(0, Math.floor(entryFeeLamports)) * Math.max(0, Math.floor(fundedPlayers));
  const rakeLamports = Math.floor((grossLamports * Math.max(0, Math.min(10_000, rakeBps))) / 10_000);
  const distributableLamports = grossLamports - rakeLamports;
  // Prize places never outnumber the funded entries that actually placed, so the whole pot always pays out.
  const places = Math.max(1, Math.min(Math.floor(fundedPlayers), Math.floor(placedEntries)));
  const payouts = payoutBpsForPlayers(places).map((bps) => Math.floor((distributableLamports * bps) / 10_000));
  payouts[0] += distributableLamports - payouts.reduce((sum, value) => sum + value, 0);
  return { grossLamports, rakeLamports, distributableLamports, payouts };
}

export type SettlementRecipient = {
  position: number;
  userId: string;
  displayName: string;
  walletAddress: string | null;
  amountLamports: number;
};

export type SettlementPlan = {
  mode: "payout" | "refund";
  grossLamports: number;
  rakeLamports: number;
  distributableLamports: number;
  payouts: number[];
  recipients: SettlementRecipient[];
};

/**
 * Who gets paid when a devnet wager room settles.
 * - Payout: the pot (after the rake) is split only among funded entries that placed, using the
 *   podium table for that many places (1 = whole pot, 2 = 70/30, 3+ = 60/30/10). Funded players
 *   who did not submit forfeit their stake into the pot.
 * - Refund: if no funded entry placed (including a round that was never judged: fewer than two
 *   submissions or no ballots), every stake goes back to its wallet with no rake. Each
 *   refund keeps back an equal share of the network fee reserve so the escrow can pay the fee.
 */
export function settlementPlan(bundle: BattleBundle, ranking: RankedSubmission[]): SettlementPlan {
  const stakes = bundle.stakes ?? [];
  const placed = hasScoredResult(bundle)
    ? ranking.filter((entry) => stakes.some((stake) => stake.userId === entry.submission.userId))
    : [];
  if (!placed.length) {
    const feeShare = stakes.length ? Math.ceil(DEVNET_FEE_RESERVE_LAMPORTS / stakes.length) : 0;
    const recipients = stakes.map((stake, index) => ({
      position: index + 1,
      userId: stake.userId,
      displayName: bundle.players.find((player) => player.userId === stake.userId)?.displayName ?? "Anonymous",
      walletAddress: stake.walletAddress,
      amountLamports: Math.max(0, stake.amountLamports - feeShare),
    }));
    const grossLamports = stakes.reduce((sum, stake) => sum + stake.amountLamports, 0);
    return {
      mode: "refund",
      grossLamports,
      rakeLamports: 0,
      // What actually leaves the escrow: the stakes minus the kept-back network fee shares.
      distributableLamports: recipients.reduce((sum, recipient) => sum + recipient.amountLamports, 0),
      payouts: recipients.map((recipient) => recipient.amountLamports),
      recipients,
    };
  }
  const economy = calculateRoomEconomy(bundle.battle.entryFeeLamports ?? 0, stakes.length, bundle.battle.rakeBps ?? 0, placed.length);
  const recipients = placed.slice(0, economy.payouts.length).map((entry, index) => ({
    position: index + 1,
    userId: entry.submission.userId,
    displayName: entry.player?.displayName ?? "Anonymous",
    walletAddress: stakes.find((stake) => stake.userId === entry.submission.userId)?.walletAddress ?? null,
    amountLamports: economy.payouts[index] ?? 0,
  }));
  return { mode: "payout", ...economy, recipients };
}

export function settlementRecipients(bundle: BattleBundle, ranking: RankedSubmission[]) {
  return settlementPlan(bundle, ranking).recipients;
}
