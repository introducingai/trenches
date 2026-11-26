import type { BattleBundle, Medal, RankedSubmission } from "./types";

const points: Record<Medal, number> = { gold: 3, silver: 2, bronze: 1 };
export const MIN_SCORABLE_SUBMISSIONS = 4;

export function medalPoints(medal: Medal) {
  return points[medal];
}

export function calculateRanking(bundle: BattleBundle): RankedSubmission[] {
  return bundle.submissions
    .map((submission) => {
      const votes = bundle.votes.filter((vote) => vote.submissionId === submission.id);
      return {
        submission,
        player: bundle.players.find((player) => player.userId === submission.userId),
        points: votes.reduce((total, vote) => total + vote.points, 0),
        medals: {
          gold: votes.filter((vote) => vote.medal === "gold").length,
          silver: votes.filter((vote) => vote.medal === "silver").length,
          bronze: votes.filter((vote) => vote.medal === "bronze").length,
        },
      };
    })
    .sort(
      (left, right) =>
        right.points - left.points ||
        right.medals.gold - left.medals.gold ||
        right.medals.silver - left.medals.silver ||
        left.submission.submittedAt.localeCompare(right.submission.submittedAt),
    );
}

export function disqualifiedPlayers(bundle: BattleBundle) {
  const submitted = new Set(bundle.submissions.map((submission) => submission.userId));
  return bundle.players.filter((player) => !submitted.has(player.userId));
}

export function hasScoredResult(bundle: BattleBundle) {
  return bundle.submissions.length >= 2 && bundle.votes.length > 0;
}

export function resultPayload(bundle: BattleBundle) {
  const ranking = calculateRanking(bundle);
  return {
    schemaVersion: 2,
    outcome:
      !hasScoredResult(bundle)
        ? "insufficient_submissions"
        : "scored",
    battleId: bundle.battle.id,
    sessionId: bundle.battle.sessionId ?? bundle.battle.id,
    roundId: bundle.battle.roundId ?? bundle.battle.id,
    roundNumber: bundle.battle.roundNumber ?? 1,
    roomCode: bundle.battle.roomCode,
    kitId: bundle.kit.id,
    prompt: bundle.battle.prompt,
    finishedAt: new Date().toISOString(),
    ranking: ranking.map((entry, position) => ({
      position: position + 1,
      submissionId: entry.submission.id,
      creatorId: entry.submission.userId,
      imageUrl: entry.submission.imageUrl,
      scene: entry.submission.canvasScene,
      points: entry.points,
      medals: entry.medals,
    })),
    disqualified: disqualifiedPlayers(bundle).map((player) => ({
      playerId: player.userId,
      displayName: player.displayName,
      reason: "no_submission_before_deadline",
    })),
    votes: bundle.votes.map(({ voterId, submissionId, medal, points: score }) => ({
      voterId,
      submissionId,
      medal,
      points: score,
    })),
  };
}
