import assert from "node:assert/strict";
import test from "node:test";
import { calculateRoomEconomy, DEVNET_FEE_RESERVE_LAMPORTS, LAMPORTS_PER_SOL, settlementPlan } from "./economy";
import { calculateRanking } from "./ranking";
import type { Battle, BattleBundle, Submission } from "./types";

test("four 0.1 SOL devnet stakes split 60/30/10 after a five percent rake", () => {
  const result = calculateRoomEconomy(LAMPORTS_PER_SOL / 10, 4, 500);
  assert.equal(result.grossLamports, 400_000_000);
  assert.equal(result.rakeLamports, 20_000_000);
  assert.deepEqual(result.payouts, [228_000_000, 114_000_000, 38_000_000]);
  assert.equal(result.payouts.reduce((sum, value) => sum + value, 0), result.distributableLamports);
});

test("a two-player devnet smoke test settles the full distributable pot 70/30", () => {
  const result = calculateRoomEconomy(LAMPORTS_PER_SOL / 10, 2, 500);
  assert.equal(result.grossLamports, 200_000_000);
  assert.equal(result.rakeLamports, 10_000_000);
  assert.deepEqual(result.payouts, [133_000_000, 57_000_000]);
  assert.equal(result.payouts.reduce((sum, value) => sum + value, 0), result.distributableLamports);
});

// Short paid rooms: the pot is split only among funded entries that placed, so it always pays out.
const FEE = LAMPORTS_PER_SOL / 10;
const playedAt = (second: number) => new Date(Date.UTC(2026, 11, 13, 12, 0, second)).toISOString();

function wagerRoom(staked: string[], submitted: string[], votes: Array<{ voter: string; gold: string; silver?: string }>): BattleBundle {
  return {
    battle: { id: "b", roomCode: "ROOM", prompt: "a brief", status: "finished", isWager: true, entryFeeLamports: FEE, rakeBps: 500 } as unknown as Battle,
    kit: { id: "kit" } as unknown as BattleBundle["kit"],
    players: staked.map((userId) => ({ id: `p-${userId}`, battleId: "b", userId, displayName: userId.toUpperCase(), joinedAt: playedAt(0) })),
    submissions: submitted.map((userId, index) => ({
      id: `s-${userId}`, battleId: "b", userId, canvasScene: {} as Submission["canvasScene"], imageUrl: `/img/${userId}.png`, submittedAt: playedAt(index + 1),
    })),
    votes: votes.flatMap(({ voter, gold, silver }) => [
      { id: `${voter}-g`, battleId: "b", voterId: voter, submissionId: `s-${gold}`, medal: "gold" as const, points: 3, createdAt: playedAt(30) },
      ...(silver ? [{ id: `${voter}-s`, battleId: "b", voterId: voter, submissionId: `s-${silver}`, medal: "silver" as const, points: 2, createdAt: playedAt(30) }] : []),
    ]),
    stakes: staked.map((userId) => ({
      id: `k-${userId}`, battleId: "b", userId, walletAddress: `wallet-${userId}`, amountLamports: FEE, txSignature: `tx-${userId}`, status: "confirmed" as const, createdAt: playedAt(0),
    })),
  };
}

test("four funded players with two placed entries split the whole pot 70/30 between them", () => {
  const room = wagerRoom(["a", "b", "c", "d"], ["a", "b"], [{ voter: "a", gold: "b" }, { voter: "b", gold: "a" }, { voter: "c", gold: "b", silver: "a" }]);
  const plan = settlementPlan(room, calculateRanking(room));
  assert.equal(plan.mode, "payout");
  assert.equal(plan.grossLamports, 400_000_000);
  assert.equal(plan.rakeLamports, 20_000_000);
  assert.deepEqual(plan.recipients.map((recipient) => [recipient.userId, recipient.walletAddress, recipient.amountLamports]), [
    ["b", "wallet-b", 266_000_000],
    ["a", "wallet-a", 114_000_000],
  ]);
  // Nothing is left behind: every lamport after the rake reaches a placed entry.
  assert.equal(plan.recipients.reduce((sum, recipient) => sum + recipient.amountLamports, 0), plan.distributableLamports);
});

test("a submission from a player who never funded a seat cannot take a prize place", () => {
  const room = wagerRoom(["a", "b", "c"], ["a", "b", "c"], [{ voter: "a", gold: "b", silver: "c" }, { voter: "b", gold: "a" }]);
  room.submissions.push({ ...room.submissions[0], id: "s-x", userId: "x" });
  room.votes.push({ id: "c-g", battleId: "b", voterId: "c", submissionId: "s-x", medal: "gold", points: 30, createdAt: playedAt(30) });
  const plan = settlementPlan(room, calculateRanking(room));
  assert.equal(plan.mode, "payout");
  assert.ok(plan.recipients.every((recipient) => recipient.walletAddress));
  assert.ok(!plan.recipients.some((recipient) => recipient.userId === "x"));
  assert.equal(plan.recipients.reduce((sum, recipient) => sum + recipient.amountLamports, 0), plan.distributableLamports);
});

test("a room with no valid entries refunds every stake with no rake", () => {
  for (const room of [
    wagerRoom(["a", "b", "c"], [], []),
    wagerRoom(["a", "b", "c"], ["a", "b"], []), // submitted but never judged
  ]) {
    const plan = settlementPlan(room, calculateRanking(room));
    assert.equal(plan.mode, "refund");
    assert.equal(plan.rakeLamports, 0);
    assert.deepEqual(plan.recipients.map((recipient) => recipient.walletAddress), ["wallet-a", "wallet-b", "wallet-c"]);
    // Each refund keeps back an equal share of the escrow's network fee reserve and nothing more.
    const feeShare = Math.ceil(DEVNET_FEE_RESERVE_LAMPORTS / 3);
    assert.ok(plan.recipients.every((recipient) => recipient.amountLamports === FEE - feeShare));
    assert.ok(plan.grossLamports - plan.recipients.reduce((sum, recipient) => sum + recipient.amountLamports, 0) >= DEVNET_FEE_RESERVE_LAMPORTS);
    assert.equal(plan.distributableLamports, plan.recipients.reduce((sum, recipient) => sum + recipient.amountLamports, 0));
  }
});

test("the create-page preview is unchanged when every funded player places", () => {
  assert.deepEqual(calculateRoomEconomy(FEE, 4, 500, 4).payouts, calculateRoomEconomy(FEE, 4, 500).payouts);
  assert.deepEqual(calculateRoomEconomy(FEE, 4, 500, 1).payouts, [380_000_000]);
});
