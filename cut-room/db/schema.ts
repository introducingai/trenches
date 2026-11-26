import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const battles = sqliteTable("battles", {
  id: text("id").primaryKey(),
  sessionId: text("session_id"),
  roundId: text("round_id"),
  roundNumber: integer("round_number").notNull().default(1),
  targetWins: integer("target_wins").notNull().default(2),
  roomCode: text("room_code").notNull(),
  title: text("title").notNull(),
  prompt: text("prompt").notNull(),
  durationSeconds: integer("duration_seconds").notNull().default(180),
  votingSeconds: integer("voting_seconds").notNull().default(90),
  maxPlayers: integer("max_players").notNull().default(4),
  minimumPlayers: integer("minimum_players").notNull().default(2),
  kitId: text("kit_id").notNull(),
  kitSnapshot: text("kit_snapshot"),
  hostUserId: text("host_user_id").notNull(),
  isRanked: integer("is_ranked", { mode: "boolean" }).notNull().default(false),
  isWager: integer("is_wager", { mode: "boolean" }).notNull().default(false),
  testMode: integer("test_mode", { mode: "boolean" }).notNull().default(true),
  status: text("status").notNull().default("waiting"),
  mutationRule: text("mutation_rule").notNull(),
  startsAt: text("starts_at"),
  endsAt: text("ends_at"),
  mutationRevealsAt: text("mutation_reveals_at"),
  votingStartsAt: text("voting_starts_at"),
  votingEndsAt: text("voting_ends_at"),
  revealAt: text("reveal_at"),
  finishedAt: text("finished_at"),
  resultPayload: text("result_payload"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("battles_room_code_unique").on(table.roomCode),
  index("battles_status_idx").on(table.status),
]);

export const battlePlayers = sqliteTable("battle_players", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  displayName: text("display_name").notNull(),
  resident: text("resident"),
  seatTokenHash: text("seat_token_hash"),
  readyAt: text("ready_at"),
  joinedAt: text("joined_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("battle_players_battle_user_unique").on(table.battleId, table.userId),
  index("battle_players_battle_idx").on(table.battleId),
]);

export const battleMessages = sqliteTable("battle_messages", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("battle_messages_battle_created_idx").on(table.battleId, table.createdAt),
]);

export const battleEconomies = sqliteTable("battle_economies", {
  battleId: text("battle_id").primaryKey().references(() => battles.id, { onDelete: "cascade" }),
  mode: text("mode").notNull().default("devnet_wager"),
  entryFeeLamports: integer("entry_fee_lamports").notNull(),
  rakeBps: integer("rake_bps").notNull().default(500),
  escrowAddress: text("escrow_address").notNull(),
  settlementStatus: text("settlement_status").notNull().default("pending"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const battleStakes = sqliteTable("battle_stakes", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  walletAddress: text("wallet_address").notNull(),
  amountLamports: integer("amount_lamports").notNull(),
  txSignature: text("tx_signature").notNull(),
  status: text("status").notNull().default("confirmed"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("battle_stakes_battle_user_unique").on(table.battleId, table.userId),
  uniqueIndex("battle_stakes_signature_unique").on(table.txSignature),
  index("battle_stakes_battle_idx").on(table.battleId),
]);

export const battleSettlements = sqliteTable("battle_settlements", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  txSignature: text("tx_signature").notNull(),
  grossLamports: integer("gross_lamports").notNull(),
  rakeLamports: integer("rake_lamports").notNull(),
  payoutLamports: text("payout_lamports").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("battle_settlements_battle_unique").on(table.battleId),
  uniqueIndex("battle_settlements_signature_unique").on(table.txSignature),
]);

export const submissions = sqliteTable("submissions", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  roundId: text("round_id"),
  canvasScene: text("canvas_scene").notNull(),
  imageKey: text("image_key").notNull(),
  submittedAt: text("submitted_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("submissions_battle_user_unique").on(table.battleId, table.userId),
  index("submissions_battle_idx").on(table.battleId),
]);

export const votes = sqliteTable("votes", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  voterId: text("voter_id").notNull(),
  roundId: text("round_id"),
  submissionId: text("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
  medal: text("medal").notNull(),
  points: integer("points").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("votes_battle_voter_medal_unique").on(table.battleId, table.voterId, table.medal),
  index("votes_battle_idx").on(table.battleId),
]);

export const battleDrafts = sqliteTable("battle_drafts", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  roundId: text("round_id").notNull(),
  userId: text("user_id").notNull(),
  canvasScene: text("canvas_scene").notNull(),
  imageKey: text("image_key").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("battle_drafts_round_user_unique").on(table.battleId, table.roundId, table.userId),
  index("battle_drafts_round_idx").on(table.battleId, table.roundId),
]);

export const roundResults = sqliteTable("round_results", {
  id: text("id").primaryKey(),
  battleId: text("battle_id").notNull().references(() => battles.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull(),
  roundId: text("round_id").notNull(),
  roundNumber: integer("round_number").notNull(),
  resultPayload: text("result_payload").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("round_results_round_unique").on(table.battleId, table.roundId),
  index("round_results_session_idx").on(table.battleId, table.sessionId),
]);
