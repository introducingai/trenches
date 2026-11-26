import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BATTLE_TIMING,
  advanceBattleLifecycle,
  canSubmitEntry,
  canSubmitVote,
  deriveDisplayStatus,
  scheduleBattleStart,
  transitionBattle,
  validateBallot,
  validateBattleJoin,
} from "./lifecycle";
import type { Battle, BattlePlayer, Submission } from "./types";

function waitingBattle(): Battle {
  return {
    id: "battle",
    roomCode: "TEST12",
    title: "Test",
    prompt: "Prompt",
    durationSeconds: 60,
    maxPlayers: 4,
    kitId: "kit",
    hostUserId: "host",
    isRanked: false,
    isWager: false,
    status: "waiting",
    mutationRule: "Mutate",
    startsAt: null,
    endsAt: null,
    mutationRevealsAt: null,
    votingStartsAt: null,
    votingEndsAt: null,
    revealAt: null,
    finishedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    resultPayload: null,
  };
}

const epoch = new Date("2026-01-01T00:00:00.000Z");
const entry = (id: string, userId: string): Submission => ({
  id,
  userId,
  battleId: "battle",
  imageUrl: "/submission.png",
  submittedAt: epoch.toISOString(),
  canvasScene: { version: 1, width: 1, height: 1, background: "#000", nodes: [] },
});
const player = (id: string): BattlePlayer => ({
  id,
  battleId: "battle",
  userId: id,
  displayName: id,
  joinedAt: epoch.toISOString(),
});

describe("battle lifecycle", () => {
  it("schedules countdown and derives timed creation phases", () => {
    const battle = scheduleBattleStart(waitingBattle(), epoch);
    assert.equal(battle.status, "countdown");
    assert.equal(deriveDisplayStatus(battle, epoch), "countdown");
    assert.equal(
      deriveDisplayStatus(battle, new Date(epoch.getTime() + BATTLE_TIMING.countdownSeconds * 1000)),
      "creating",
    );
    assert.equal(deriveDisplayStatus(battle, new Date(epoch.getTime() + 36_000)), "mutation_revealed");
  });

  it("blocks non-host starts and early system transitions", () => {
    assert.equal(transitionBattle(waitingBattle(), "countdown", { actor: "player", now: epoch }).ok, false);
    const battle = scheduleBattleStart(waitingBattle(), epoch);
    assert.equal(transitionBattle(battle, "creating", { actor: "system", now: epoch }).ok, false);
  });

  it("blocks duplicate joins and rooms beyond their configured capacity", () => {
    const battle = waitingBattle();
    const players = [player("one"), player("two"), player("three"), player("four")];
    assert.equal(validateBattleJoin(battle, [player("one")], "one"), "You already joined this battle.");
    assert.equal(validateBattleJoin(battle, players, "five"), "This room is full.");
    assert.equal(validateBattleJoin(battle, [player("one")], "five"), null);
  });

  it("enforces entry and vote windows from authoritative deadlines", () => {
    const battle = scheduleBattleStart(waitingBattle(), epoch);
    const creating = { ...battle, status: "creating" as const };
    assert.equal(canSubmitEntry(creating, new Date(epoch.getTime() + 10_000)), true);
    assert.equal(canSubmitEntry(creating, new Date(epoch.getTime() + 70_000)), false);
    const voting = {
      ...creating,
      status: "voting" as const,
      votingStartsAt: new Date(epoch.getTime() + 70_000).toISOString(),
      votingEndsAt: new Date(epoch.getTime() + 160_000).toISOString(),
    };
    assert.equal(canSubmitVote(voting, new Date(epoch.getTime() + 80_000)), true);
    assert.equal(canSubmitVote(voting, new Date(epoch.getTime() + 170_000)), false);
  });

  it("advances due transitions only after entry processing and vote completion", () => {
    const started = scheduleBattleStart(waitingBattle(), epoch);
    const afterDeadline = new Date(epoch.getTime() + 70_000);
    const locked = advanceBattleLifecycle(started, { now: afterDeadline, entriesProcessed: false });
    assert.equal(locked.status, "submitting_locked");
    const voting = advanceBattleLifecycle(locked, { now: afterDeadline, entriesProcessed: true });
    assert.equal(voting.status, "voting");
    const reveal = advanceBattleLifecycle(voting, {
      now: afterDeadline,
      entriesProcessed: true,
      allEligibleVotesIn: true,
    });
    assert.equal(reveal.status, "reveal");
    const finished = advanceBattleLifecycle(reveal, {
      now: new Date(afterDeadline.getTime() + BATTLE_TIMING.revealSeconds * 1000),
      entriesProcessed: true,
    });
    assert.equal(finished.status, "finished");
  });

  it("rejects duplicate, self-directed, and repeated ballots", () => {
    const submissions = [entry("mine", "me"), entry("a", "a"), entry("b", "b"), entry("c", "c")];
    assert.equal(
      validateBallot(submissions, "me", { gold: "a", silver: "a", bronze: "c" }),
      "Each medal must go to a different submission.",
    );
    assert.equal(
      validateBallot(submissions, "me", { gold: "mine", silver: "b", bronze: "c" }),
      "You cannot award a medal to your own operation.",
    );
    assert.equal(
      validateBallot(submissions, "me", { gold: "a", silver: "b", bronze: "c" }, true),
      "Your ballot is already sealed.",
    );
    assert.equal(validateBallot(submissions, "me", { gold: "a", silver: "b", bronze: "c" }), null);
  });
});
