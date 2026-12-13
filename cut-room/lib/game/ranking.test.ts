import assert from "node:assert/strict";
import test from "node:test";
import { advanceBattleLifecycle, scheduleBattleStart, validateBallot } from "./lifecycle";
import { calculateRanking, disqualifiedPlayers, hasScoredResult, medalPoints, resultPayload } from "./ranking";
import type { Battle, BattleBundle, Medal, Submission, Vote } from "./types";

const scene = { nodes: [], strokes: [] } as unknown as Submission["canvasScene"];

function submission(userId: string, second: number): Submission {
  return {
    id: `s-${userId}`,
    battleId: "b",
    userId,
    canvasScene: scene,
    imageUrl: `/img/${userId}.png`,
    submittedAt: new Date(Date.UTC(2026, 11, 13, 12, 0, second)).toISOString(),
  };
}

function ballot(voterId: string, choices: Record<Medal, string>): Vote[] {
  return (Object.entries(choices) as [Medal, string][]).map(([medal, target]) => ({
    id: `${voterId}-${medal}`,
    battleId: "b",
    voterId,
    submissionId: `s-${target}`,
    medal,
    points: medalPoints(medal),
    createdAt: "2026-12-13T12:05:00.000Z",
  }));
}

function bundle(userIds: string[], submitted: string[], votes: Vote[] = []): BattleBundle {
  return {
    battle: { id: "b", roomCode: "ROOM", prompt: "a brief", status: "reveal" } as unknown as Battle,
    kit: { id: "kit" } as unknown as BattleBundle["kit"],
    players: userIds.map((userId) => ({ id: `p-${userId}`, battleId: "b", userId, displayName: userId.toUpperCase(), joinedAt: "2026-12-13T11:59:00.000Z" })),
    submissions: submitted.map((userId, index) => submission(userId, index)),
    votes,
  };
}

test("medals score 3, 2 and 1 and rank by points", () => {
  const round = bundle(["a", "b", "c", "d"], ["a", "b", "c", "d"], [
    ...ballot("a", { gold: "b", silver: "c", bronze: "d" }),
    ...ballot("b", { gold: "c", silver: "a", bronze: "d" }),
    ...ballot("c", { gold: "b", silver: "d", bronze: "a" }),
    ...ballot("d", { gold: "b", silver: "c", bronze: "a" }),
  ]);
  const ranking = calculateRanking(round);
  assert.deepEqual(ranking.map((entry) => [entry.submission.userId, entry.points]), [["b", 9], ["c", 7], ["a", 4], ["d", 4]]);
  assert.deepEqual(ranking[0].medals, { gold: 3, silver: 0, bronze: 0 });
  // Every ballot hands out exactly six points.
  assert.equal(ranking.reduce((sum, entry) => sum + entry.points, 0), 6 * 4);
});

test("equal points break on golds, then silvers, then the earlier submission", () => {
  const golds = calculateRanking(bundle(["a", "b", "c", "d"], ["a", "b", "c", "d"], [
    ...ballot("c", { gold: "a", silver: "d", bronze: "b" }),
    ...ballot("d", { gold: "c", silver: "b", bronze: "a" }),
    ...ballot("a", { gold: "d", silver: "b", bronze: "c" }),
  ]));
  // a and c both have 4 points from one gold and one bronze, so the earlier submission (a) ranks first.
  const a = golds.find((entry) => entry.submission.userId === "a")!;
  const c = golds.find((entry) => entry.submission.userId === "c")!;
  assert.equal(a.points, c.points);
  assert.ok(golds.indexOf(a) < golds.indexOf(c), "earlier submission ranks first on a full tie");

  const silverBeatsBronzes = calculateRanking(bundle(["a", "b", "x", "y", "z"], ["b", "a", "x", "y", "z"], [
    ...ballot("x", { gold: "y", silver: "a", bronze: "b" }),
    ...ballot("y", { gold: "z", silver: "x", bronze: "b" }),
  ]));
  const order = silverBeatsBronzes.map((entry) => entry.submission.userId);
  // a has one silver (2) and b two bronzes (2). b submitted first, so only the silver tie-break puts a ahead.
  assert.ok(order.indexOf("a") < order.indexOf("b"));
});

test("players without a submission are disqualified and never ranked", () => {
  const round = bundle(["a", "b", "c"], ["a", "c"]);
  assert.deepEqual(disqualifiedPlayers(round).map((player) => player.userId), ["b"]);
  assert.deepEqual(calculateRanking(round).map((entry) => entry.submission.userId), ["a", "c"]);
});

test("a round is scored only with two submissions and at least one medal", () => {
  assert.equal(hasScoredResult(bundle(["a"], ["a"], [])), false);
  assert.equal(hasScoredResult(bundle(["a", "b"], ["a", "b"], [])), false);
  const twoSeat = bundle(["a", "b"], ["a", "b"], ballot("a", { gold: "b", silver: "b", bronze: "b" }).slice(0, 1));
  assert.equal(hasScoredResult(twoSeat), true);
  assert.equal(resultPayload(twoSeat).outcome, "scored");
  assert.equal(resultPayload(bundle(["a", "b"], ["a"], [])).outcome, "insufficient_submissions");
});

test("the result payload lists every vote, ranks positions from 1 and names the disqualified", () => {
  const round = bundle(["a", "b", "c", "d", "e"], ["a", "b", "c", "d"], [
    ...ballot("a", { gold: "b", silver: "c", bronze: "d" }),
  ]);
  const payload = resultPayload(round);
  assert.deepEqual(payload.ranking.map((entry) => entry.position), [1, 2, 3, 4]);
  assert.equal(payload.ranking[0].creatorId, "b");
  assert.equal(payload.votes.length, 3);
  assert.deepEqual(payload.disqualified, [{ playerId: "e", displayName: "E", reason: "no_submission_before_deadline" }]);
});

test("a four-seat ballot must give three different medals to three other works", () => {
  const subs = ["a", "b", "c", "d"].map((userId, index) => submission(userId, index));
  assert.equal(validateBallot(subs, "a", { gold: "s-b", silver: "s-c", bronze: "s-d" }), null);
  assert.match(validateBallot(subs, "a", { gold: "s-a", silver: "s-c", bronze: "s-d" }) ?? "", /own operation/);
  assert.match(validateBallot(subs, "a", { gold: "s-b", silver: "s-b", bronze: "s-d" }) ?? "", /different submission/);
  assert.match(validateBallot(subs, "e", { gold: "s-b", silver: "s-c", bronze: "s-d" }) ?? "", /Disqualified/);
  assert.match(validateBallot(subs, "a", { gold: "s-b", silver: "s-c", bronze: "s-d" }, true) ?? "", /sealed/);
});

test("system time walks a round from countdown to finished in order", () => {
  const start = new Date("2026-12-13T12:00:00.000Z");
  const waiting = { id: "b", status: "waiting", durationSeconds: 120 } as unknown as Battle;
  let battle = scheduleBattleStart(waiting, start);
  assert.equal(battle.status, "countdown");
  const at = (seconds: number) => new Date(start.getTime() + seconds * 1000);

  battle = advanceBattleLifecycle(battle, { now: at(6) });
  assert.equal(battle.status, "creating");
  battle = advanceBattleLifecycle(battle, { now: at(66) });
  assert.equal(battle.status, "mutation_revealed");
  battle = advanceBattleLifecycle(battle, { now: at(126) });
  assert.equal(battle.status, "submitting_locked", "voting waits until entries are processed");
  battle = advanceBattleLifecycle(battle, { now: at(127), entriesProcessed: true });
  assert.equal(battle.status, "voting");
  battle = advanceBattleLifecycle(battle, { now: at(128), entriesProcessed: true, allEligibleVotesIn: true });
  assert.equal(battle.status, "reveal");
  battle = advanceBattleLifecycle(battle, { now: at(131), entriesProcessed: true });
  assert.equal(battle.status, "reveal", "reveal holds for four seconds");
  battle = advanceBattleLifecycle(battle, { now: at(133), entriesProcessed: true });
  assert.equal(battle.status, "finished");
  assert.equal(advanceBattleLifecycle(battle, { now: at(999), entriesProcessed: true }).status, "finished");
});
