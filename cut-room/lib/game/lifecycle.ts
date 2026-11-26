import type { Battle, BattlePlayer, BattleStatus, Medal, Submission } from "./types";

export const BATTLE_TIMING = {
  countdownSeconds: 5,
  votingSeconds: 90,
  revealSeconds: 4,
} as const;

export const LIFECYCLE_SEQUENCE: BattleStatus[] = [
  "waiting",
  "countdown",
  "creating",
  "mutation_revealed",
  "submitting_locked",
  "voting",
  "reveal",
  "finished",
];

type TransitionActor = "host" | "system" | "player";

export type TransitionContext = {
  actor: TransitionActor;
  now?: Date;
  entriesProcessed?: boolean;
  allEligibleVotesIn?: boolean;
};

type TransitionResult =
  | { ok: true; battle: Battle }
  | { ok: false; reason: string };

function time(value: string | null) {
  return value ? new Date(value).getTime() : null;
}

function isDue(value: string | null, now: Date) {
  const scheduled = time(value);
  return scheduled !== null && now.getTime() >= scheduled;
}

function isoPlus(date: Date, seconds: number) {
  return new Date(date.getTime() + seconds * 1000).toISOString();
}

export function scheduleBattleStart(battle: Battle, now = new Date()): Battle {
  const startsAt = isoPlus(now, BATTLE_TIMING.countdownSeconds);
  const startsTime = new Date(startsAt);
  return {
    ...battle,
    status: "countdown",
    startsAt,
    mutationRevealsAt: isoPlus(startsTime, Math.ceil(battle.durationSeconds / 2)),
    endsAt: isoPlus(startsTime, battle.durationSeconds),
    votingStartsAt: null,
    votingEndsAt: null,
    revealAt: null,
    finishedAt: null,
  };
}

export function deriveDisplayStatus(battle: Battle, now = new Date()): BattleStatus {
  if (battle.status === "cancelled" || battle.status === "finished") return battle.status;
  if (!battle.startsAt) return "waiting";
  if (!isDue(battle.startsAt, now)) return "countdown";
  if (!isDue(battle.mutationRevealsAt, now)) return "creating";
  if (!isDue(battle.endsAt, now)) return "mutation_revealed";
  if (!battle.votingStartsAt) return "submitting_locked";
  if (!battle.revealAt && !isDue(battle.votingEndsAt, now)) return "voting";
  if (battle.revealAt) return "reveal";
  return battle.status;
}

export function canSubmitEntry(battle: Battle, now = new Date()) {
  const phase = deriveDisplayStatus(battle, now);
  return (
    (phase === "creating" || phase === "mutation_revealed") &&
    Boolean(battle.endsAt) &&
    !isDue(battle.endsAt, now)
  );
}

export function canSubmitVote(battle: Battle, now = new Date()) {
  return (
    deriveDisplayStatus(battle, now) === "voting" &&
    Boolean(battle.votingEndsAt) &&
    !isDue(battle.votingEndsAt, now)
  );
}

export function validateBattleJoin(battle: Battle, players: BattlePlayer[], userId: string) {
  if (battle.status !== "waiting") return "This battle has already started.";
  if (players.some((player) => player.battleId === battle.id && player.userId === userId)) {
    return "You already joined this battle.";
  }
  if (players.filter((player) => player.battleId === battle.id).length >= battle.maxPlayers) {
    return "This room is full.";
  }
  return null;
}

export function validateBallot(
  submissions: Submission[],
  userId: string,
  choices: Record<Medal, string>,
  alreadyVoted = false,
) {
  if (alreadyVoted) return "Your ballot is already sealed.";
  if (!submissions.some((submission) => submission.userId === userId)) {
    return "Disqualified operators cannot submit a ballot.";
  }
  const submissionIds = Object.values(choices);
  if (new Set(submissionIds).size !== 3) return "Each medal must go to a different submission.";
  if (submissions.some((submission) => submission.userId === userId && submissionIds.includes(submission.id))) {
    return "You cannot award a medal to your own operation.";
  }
  const validTargets = submissions.filter(
    (submission) => submission.userId !== userId && submissionIds.includes(submission.id),
  );
  if (validTargets.length !== 3) return "Ballot targets are invalid.";
  return null;
}

export function remainingSeconds(deadline: string | null, now = new Date()) {
  if (!deadline) return 0;
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - now.getTime()) / 1000));
}

export function lifecycleNeedsSync(battle: Battle, now = new Date()) {
  if (battle.status === "countdown") return isDue(battle.startsAt, now);
  if (battle.status === "creating") return isDue(battle.mutationRevealsAt, now);
  if (battle.status === "mutation_revealed") return isDue(battle.endsAt, now);
  if (battle.status === "submitting_locked") return true;
  if (battle.status === "voting") return isDue(battle.votingEndsAt, now);
  if (battle.status === "reveal") {
    return Boolean(
      battle.revealAt &&
        now.getTime() >= new Date(battle.revealAt).getTime() + BATTLE_TIMING.revealSeconds * 1000,
    );
  }
  return false;
}

export function transitionBattle(
  battle: Battle,
  target: BattleStatus,
  context: TransitionContext,
): TransitionResult {
  const now = context.now ?? new Date();
  if (battle.status === "cancelled" || battle.status === "finished") {
    return { ok: false, reason: "Terminal battles cannot transition." };
  }

  if (battle.status === "waiting" && target === "countdown") {
    if (context.actor !== "host" && context.actor !== "system") {
      return { ok: false, reason: "Only the host or system may start a battle." };
    }
    return { ok: true, battle: scheduleBattleStart(battle, now) };
  }

  if (context.actor !== "system") {
    return { ok: false, reason: "Only system time may advance an active battle." };
  }

  if (battle.status === "countdown" && target === "creating") {
    if (!isDue(battle.startsAt, now)) return { ok: false, reason: "Countdown has not expired." };
    return { ok: true, battle: { ...battle, status: target } };
  }

  if (battle.status === "creating" && target === "mutation_revealed") {
    if (!isDue(battle.mutationRevealsAt, now)) return { ok: false, reason: "Mutation reveal is not due." };
    return { ok: true, battle: { ...battle, status: target } };
  }

  if (battle.status === "mutation_revealed" && target === "submitting_locked") {
    if (!isDue(battle.endsAt, now)) return { ok: false, reason: "Submission deadline has not passed." };
    return { ok: true, battle: { ...battle, status: target } };
  }

  if (battle.status === "submitting_locked" && target === "voting") {
    if (!context.entriesProcessed) return { ok: false, reason: "Entries must be processed before voting." };
    return {
      ok: true,
      battle: {
        ...battle,
        status: target,
        votingStartsAt: now.toISOString(),
        votingEndsAt: isoPlus(now, BATTLE_TIMING.votingSeconds),
      },
    };
  }

  if (battle.status === "voting" && target === "reveal") {
    if (!context.allEligibleVotesIn && !isDue(battle.votingEndsAt, now)) {
      return { ok: false, reason: "Voting remains open." };
    }
    return { ok: true, battle: { ...battle, status: target, revealAt: now.toISOString() } };
  }

  if (battle.status === "reveal" && target === "finished") {
    if (!battle.revealAt || now.getTime() < new Date(battle.revealAt).getTime() + BATTLE_TIMING.revealSeconds * 1000) {
      return { ok: false, reason: "Reveal delay has not elapsed." };
    }
    return { ok: true, battle: { ...battle, status: target, finishedAt: now.toISOString() } };
  }

  return { ok: false, reason: `Invalid transition: ${battle.status} -> ${target}.` };
}

export function advanceBattleLifecycle(
  battle: Battle,
  context: Omit<TransitionContext, "actor"> & { now?: Date },
) {
  const now = context.now ?? new Date();
  let next = battle;
  let changed = true;

  while (changed) {
    changed = false;
    const candidate: BattleStatus | null =
      next.status === "countdown" && isDue(next.startsAt, now)
        ? "creating"
        : next.status === "creating" && isDue(next.mutationRevealsAt, now)
          ? "mutation_revealed"
          : next.status === "mutation_revealed" && isDue(next.endsAt, now)
            ? "submitting_locked"
            : next.status === "submitting_locked" && context.entriesProcessed
              ? "voting"
              : next.status === "voting" &&
                  (context.allEligibleVotesIn || isDue(next.votingEndsAt, now))
                ? "reveal"
                : next.status === "reveal" &&
                    next.revealAt !== null &&
                    now.getTime() >= new Date(next.revealAt).getTime() + BATTLE_TIMING.revealSeconds * 1000
                  ? "finished"
                  : null;

    if (candidate) {
      const result = transitionBattle(next, candidate, {
        ...context,
        actor: "system",
        now,
      });
      if (result.ok) {
        next = result.battle;
        changed = true;
      }
    }
  }

  return next;
}
