import assert from "node:assert/strict";
import test from "node:test";
import { calculateRoomEconomy, LAMPORTS_PER_SOL } from "./economy";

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
