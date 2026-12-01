import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { Miniflare } from "miniflare";
import { setRuntimeBindings } from "./runtime-bindings";
import {
  castSharedBallot,
  createSharedRoom,
  forceSharedRoomPhase,
  joinSharedRoom,
  loadSharedBundle,
  loadSharedDraft,
  postSharedMessage,
  rematchSharedRoom,
  saveSharedDraft,
  setSharedReady,
  sharedViewerUserId,
  startSharedRoom,
  submitSharedEntry,
} from "./shared-game";
import { DEMO_KIT_ID } from "@/lib/game/demo";
import type { CanvasScene } from "@/lib/game/types";

const pixel = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const migrationFiles = [
  "drizzle/0000_redundant_emma_frost.sql",
  "drizzle/0001_military_beyonder.sql",
  "drizzle/0002_worried_raider.sql",
  "drizzle/0003_warm_guardian.sql",
  "drizzle/0004_resident_posting.sql",
];

function scene(label: string): CanvasScene {
  return {
    version: 1,
    width: 1080,
    height: 1080,
    background: "#e9e1d2",
    nodes: [{
      id: crypto.randomUUID(),
      type: "text",
      text: label,
      x: 540,
      y: 540,
      fill: "#111111",
      fontSize: 48,
      rotation: 0,
    }],
    strokes: [{ id: crypto.randomUUID(), color: "#111111", points: [10, 10, 40, 40], size: 12 }],
  };
}

describe("shared multiplayer round integrity", () => {
  it("applies the production migration over the baseline schema", async () => {
    const miniflare = new Miniflare({
      modules: true,
      script: "export default { fetch() { return new Response('ok') } }",
      d1Databases: ["DB"],
    });
    try {
      const database = await miniflare.getD1Database("DB");
      for (const filename of migrationFiles) {
        const statements = readFileSync(filename, "utf8")
          .split("--> statement-breakpoint")
          .map((statement) => statement.trim())
          .filter(Boolean);
        for (const statement of statements) await database.prepare(statement).run();
      }

      const battleColumns = await database.prepare("PRAGMA table_info(battles)").all<{ name: string }>();
      assert.equal(battleColumns.results.some((column) => column.name === "session_id"), true);
      assert.equal(battleColumns.results.some((column) => column.name === "kit_snapshot"), true);
      const tables = await database.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{ name: string }>();
      assert.equal(tables.results.some((table) => table.name === "battle_drafts"), true);
      assert.equal(tables.results.some((table) => table.name === "battle_messages"), true);
      assert.equal(tables.results.some((table) => table.name === "round_results"), true);
      assert.equal(tables.results.some((table) => table.name === "battle_economies"), true);
      assert.equal(tables.results.some((table) => table.name === "battle_stakes"), true);
      assert.equal(tables.results.some((table) => table.name === "battle_settlements"), true);
    } finally {
      await miniflare.dispose();
    }
  });

  it("persists seats and drafts, auto-submits, freezes a result, and rematches in the same room", async () => {
    const miniflare = new Miniflare({
      modules: true,
      script: "export default { fetch() { return new Response('ok') } }",
      d1Databases: ["DB"],
      r2Buckets: ["BUCKET"],
    });
    try {
      setRuntimeBindings({
        DB: await miniflare.getD1Database("DB"),
        BUCKET: await miniflare.getR2Bucket("BUCKET"),
      });
      const host = { id: "host-device", displayName: "Host", resident: "vandal-native" };
      const guest = { id: "guest-device", displayName: "Guest", resident: "captionist-jersey" };
      const created = await createSharedRoom({
        title: "Integrity test",
        prompt: "Repair the timeline",
        durationSeconds: 30,
        votingSeconds: 30,
        maxPlayers: 4,
        minimumPlayers: 2,
        kitId: DEMO_KIT_ID,
        testMode: true,
      }, host);
      const joined = await joinSharedRoom(created.battle.roomCode, guest);
      await postSharedMessage(created.battle.id, created.seatToken, "Ready when you are");
      await postSharedMessage(created.battle.id, joined.seatToken, "Let's cook");
      const withChat = await loadSharedBundle(created.battle.id);
      assert.equal(withChat?.players.find(p=>p.userId===host.id)?.resident,"vandal-native");
      assert.equal(withChat?.players.find(p=>p.userId===guest.id)?.resident,"captionist-jersey");
      assert.deepEqual(withChat?.messages?.map((message) => [message.userId, message.body]), [
        [host.id, "Ready when you are"],
        [guest.id, "Let's cook"],
      ]);
      await assert.rejects(
        () => postSharedMessage(created.battle.id, "invalid-seat", "Sneaking in"),
        /seat could not be verified/i,
      );
      await setSharedReady(created.battle.id, joined.seatToken, true);
      await startSharedRoom(created.battle.id, created.seatToken);
      await new Promise((resolve) => setTimeout(resolve, 5_100));

      await saveSharedDraft(created.battle.id, created.seatToken, scene("host"), pixel);
      const cleared = { ...scene("host"), strokes: [], nodes: [] };
      await saveSharedDraft(created.battle.id, created.seatToken, cleared, pixel);
      assert.deepEqual((await loadSharedDraft(created.battle.id, created.seatToken))?.scene, cleared);
      await saveSharedDraft(created.battle.id, created.seatToken, scene("host"), pixel);
      await saveSharedDraft(created.battle.id, joined.seatToken, scene("guest"), pixel);
      assert.equal((await loadSharedDraft(created.battle.id, created.seatToken))?.scene.strokes?.length, 1);
      await forceSharedRoomPhase(created.battle.id, created.seatToken, "end");

      const voting = await loadSharedBundle(created.battle.id);
      assert.equal(voting?.battle.status, "voting");
      assert.equal(voting?.submissions.length, 2);
      const hostSubmission = voting?.submissions.find((submission) => submission.userId === host.id);
      const guestSubmission = voting?.submissions.find((submission) => submission.userId === guest.id);
      assert.ok(hostSubmission && guestSubmission);

      await castSharedBallot(created.battle.id, created.seatToken, { gold: guestSubmission.id });
      await castSharedBallot(created.battle.id, joined.seatToken, { gold: hostSubmission.id });
      const revealed = await loadSharedBundle(created.battle.id);
      assert.equal(revealed?.battle.status, "reveal");
      assert.equal(revealed?.battle.resultPayload?.resultType, "tie");
      assert.equal(revealed?.series?.roundsPlayed, 1);

      const database = await miniflare.getD1Database("DB");
      await database.prepare("UPDATE battles SET reveal_at = ?1 WHERE id = ?2")
        .bind(new Date(Date.now() - 5_000).toISOString(), created.battle.id)
        .run();
      assert.equal((await loadSharedBundle(created.battle.id))?.battle.status, "finished");
      await rematchSharedRoom(created.battle.id, created.seatToken);

      const rematch = await loadSharedBundle(created.battle.id);
      assert.equal(rematch?.battle.status, "waiting");
      assert.equal(rematch?.battle.roundNumber, 2);
      assert.equal(rematch?.players.length, 2);
      assert.equal(rematch?.players.every((player) => !player.ready), true);
      assert.equal(rematch?.submissions.length, 0);
      assert.equal(rematch?.series?.roundsPlayed, 1);
      await assert.rejects(() => setSharedReady(created.battle.id, "invalid-seat", true), /seat could not be verified/i);
    } finally {
      await miniflare.dispose();
    }
  });

  it("ends creation and voting immediately when every participant has completed the stage", async () => {
    const miniflare = new Miniflare({
      modules: true,
      script: "export default { fetch() { return new Response('ok') } }",
      d1Databases: ["DB"],
      r2Buckets: ["BUCKET"],
    });
    try {
      const database = await miniflare.getD1Database("DB");
      for (const filename of migrationFiles) {
        const statements = readFileSync(filename, "utf8")
          .split("--> statement-breakpoint")
          .map((statement) => statement.trim())
          .filter(Boolean);
        for (const statement of statements) await database.prepare(statement).run();
      }
      setRuntimeBindings({
        DB: database,
        BUCKET: await miniflare.getR2Bucket("BUCKET"),
      });
      const host = { id: "host-quorum", displayName: "Host" };
      const guestOne = { id: "guest-one", displayName: "Guest One" };
      const guestTwo = { id: "guest-two", displayName: "Guest Two" };
      const created = await createSharedRoom({
        title: "Quorum test",
        prompt: "Finish together",
        durationSeconds: 600,
        votingSeconds: 180,
        maxPlayers: 3,
        minimumPlayers: 3,
        kitId: DEMO_KIT_ID,
        testMode: true,
      }, host);
      const joinedOne = await joinSharedRoom(created.battle.id, guestOne);
      const joinedTwo = await joinSharedRoom(created.battle.id, guestTwo);
      await setSharedReady(created.battle.id, joinedOne.seatToken, true);
      await setSharedReady(created.battle.id, joinedTwo.seatToken, true);
      await startSharedRoom(created.battle.id, created.seatToken);
      await database.prepare(
        "UPDATE battles SET status = 'creating', starts_at = ?1, mutation_reveals_at = ?2, ends_at = ?3 WHERE id = ?4",
      ).bind(
        new Date(Date.now() - 1_000).toISOString(),
        new Date(Date.now() + 300_000).toISOString(),
        new Date(Date.now() + 600_000).toISOString(),
        created.battle.id,
      ).run();

      await submitSharedEntry(created.battle.id, created.seatToken, scene("host"), pixel);
      await submitSharedEntry(created.battle.id, joinedOne.seatToken, scene("guest one"), pixel);
      assert.equal((await loadSharedBundle(created.battle.id))?.battle.status, "creating");
      await submitSharedEntry(created.battle.id, joinedTwo.seatToken, scene("guest two"), pixel);

      const voting = await loadSharedBundle(created.battle.id);
      assert.equal(voting?.battle.status, "voting");
      assert.ok(voting?.battle.endsAt && new Date(voting.battle.endsAt).getTime() < Date.now() + 2_000);
      assert.equal(await sharedViewerUserId(created.battle.id, created.seatToken), host.id);
      const hostSubmission = voting?.submissions.find((submission) => submission.userId === host.id);
      const firstSubmission = voting?.submissions.find((submission) => submission.userId === guestOne.id);
      const secondSubmission = voting?.submissions.find((submission) => submission.userId === guestTwo.id);
      assert.ok(hostSubmission && firstSubmission && secondSubmission);

      await castSharedBallot(created.battle.id, created.seatToken, {
        gold: firstSubmission.id,
        silver: secondSubmission.id,
      });
      await castSharedBallot(created.battle.id, joinedOne.seatToken, {
        gold: hostSubmission.id,
        silver: secondSubmission.id,
      });
      assert.equal((await loadSharedBundle(created.battle.id))?.battle.status, "voting");
      await castSharedBallot(created.battle.id, joinedTwo.seatToken, {
        gold: hostSubmission.id,
        silver: firstSubmission.id,
      });
      const revealed = await loadSharedBundle(created.battle.id);
      assert.equal(revealed?.battle.status, "reveal");
      assert.ok(revealed?.battle.votingEndsAt && new Date(revealed.battle.votingEndsAt).getTime() < Date.now() + 2_000);
    } finally {
      await miniflare.dispose();
    }
  });
});
