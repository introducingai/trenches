import type { BattleStatus } from "@/lib/game/types";
import type { ThreeHost, ThreeWsEmbedMode, ThreeWsPaymentMode } from "./types";

export type SurgeryThreeWsEventName =
  | "surgery.room_created"
  | "surgery.player_joined"
  | "surgery.battle_started"
  | "surgery.mutation_revealed"
  | "surgery.submission_received"
  | "surgery.voting_started"
  | "surgery.vote_received"
  | "surgery.results_revealed"
  | "surgery.winner_declared";

export type SurgeryEventBasePayload = {
  eventId: string;
  occurredAt: string;
  host: ThreeHost;
  battleId: string;
  roomCode?: string;
  mode: ThreeWsEmbedMode;
  paymentMode: ThreeWsPaymentMode;
  status?: BattleStatus;
  kitName?: string;
  prompt?: string;
  narrationHint?: string;
};

export type SurgeryRoomCreatedPayload = SurgeryEventBasePayload & {
  title: string;
  maxPlayers: number;
};

export type SurgeryPlayerJoinedPayload = SurgeryEventBasePayload & {
  playerAlias: string;
  playerCount: number;
  maxPlayers: number;
};

export type SurgeryBattleStartedPayload = SurgeryEventBasePayload & {
  durationSeconds: number;
  mutationRevealsAt?: string | null;
};

export type SurgeryMutationRevealedPayload = SurgeryEventBasePayload & {
  mutationRule: string;
  secondsRemaining?: number;
};

export type SurgerySubmissionReceivedPayload = SurgeryEventBasePayload & {
  playerAlias?: string;
  submissionCount: number;
  expectedSubmissions?: number;
};

export type SurgeryVotingStartedPayload = SurgeryEventBasePayload & {
  submissionCount: number;
  votingEndsAt?: string | null;
};

export type SurgeryVoteReceivedPayload = SurgeryEventBasePayload & {
  votesReceived: number;
  eligibleVoters: number;
};

export type SurgeryResultsRevealedPayload = SurgeryEventBasePayload & {
  totalSubmissions: number;
  resultUrl?: string;
};

export type SurgeryWinnerDeclaredPayload = SurgeryEventBasePayload & {
  winnerAlias: string;
  points: number;
  goldMedals: number;
  resultUrl?: string;
};

export type SurgeryThreeWsEvent =
  | { type: "surgery.room_created"; payload: SurgeryRoomCreatedPayload }
  | { type: "surgery.player_joined"; payload: SurgeryPlayerJoinedPayload }
  | { type: "surgery.battle_started"; payload: SurgeryBattleStartedPayload }
  | { type: "surgery.mutation_revealed"; payload: SurgeryMutationRevealedPayload }
  | { type: "surgery.submission_received"; payload: SurgerySubmissionReceivedPayload }
  | { type: "surgery.voting_started"; payload: SurgeryVotingStartedPayload }
  | { type: "surgery.vote_received"; payload: SurgeryVoteReceivedPayload }
  | { type: "surgery.results_revealed"; payload: SurgeryResultsRevealedPayload }
  | { type: "surgery.winner_declared"; payload: SurgeryWinnerDeclaredPayload };

export const SURGERY_THREEWS_EVENT_NAMES: SurgeryThreeWsEventName[] = [
  "surgery.room_created",
  "surgery.player_joined",
  "surgery.battle_started",
  "surgery.mutation_revealed",
  "surgery.submission_received",
  "surgery.voting_started",
  "surgery.vote_received",
  "surgery.results_revealed",
  "surgery.winner_declared",
];

export function normalizeSurgeryEventName(value: string): SurgeryThreeWsEventName | null {
  const prefixed = value.startsWith("surgery.") ? value : `surgery.${value}`;
  return SURGERY_THREEWS_EVENT_NAMES.includes(prefixed as SurgeryThreeWsEventName)
    ? (prefixed as SurgeryThreeWsEventName)
    : null;
}

export function eventNarrationSeed(event: SurgeryThreeWsEventName) {
  return {
    "surgery.room_created": "A new room is sterile, unstable, and open for bad decisions.",
    "surgery.player_joined": "Another operator entered the theater.",
    "surgery.battle_started": "The clock is live. The kit is contaminated.",
    "surgery.mutation_revealed": "Mutation incoming. The patient is rejecting clean design.",
    "surgery.submission_received": "A specimen hit the tray.",
    "surgery.voting_started": "The masks are on. Judging is blind.",
    "surgery.vote_received": "A medal has been grafted.",
    "surgery.results_revealed": "The sheet is coming off the patient.",
    "surgery.winner_declared": "One surgeon leaves with the chart and the damage.",
  }[event];
}
