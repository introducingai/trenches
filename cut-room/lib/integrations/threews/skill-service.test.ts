import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  createSkillSession,
  emitBattleEvent,
  getBattleEvents,
  resetSkillStoreForTests,
  setSkillPersistenceForTests,
  validateSkillSession,
  type BattleEvent,
  type SkillPersistence,
  type SkillSession,
} from "./skill-service";
import { createSkillSessionToken, hashSessionToken } from "./session-token";
import { serializeBattleEvent, serializeSseEvent } from "./sse";

function fakePersistence() {
  const sessions: SkillSession[] = [];
  const events: BattleEvent[] = [];
  const persistence: SkillPersistence = {
    async saveSession(session) {
      sessions.push(session);
    },
    async findSessionByTokenHash(tokenHash) {
      return sessions.find((session) => session.sessionTokenHash === tokenHash) ?? null;
    },
    async insertEvent(event) {
      if (event.idempotencyKey) {
        const existing = events.find(
          (candidate) =>
            candidate.battleId === event.battleId &&
            candidate.eventType === event.eventType &&
            candidate.idempotencyKey === event.idempotencyKey,
        );
        if (existing) return existing;
      }
      events.push(event);
      return event;
    },
    async getEvents(battleId, after) {
      const since = typeof after === "string" ? after : after?.createdAt;
      const sinceId = typeof after === "string" ? "" : after?.id ?? "";
      const sinceTime = since ? new Date(since).getTime() : 0;
      return events
        .filter(
          (event) =>
            event.battleId === battleId &&
            (new Date(event.createdAt).getTime() > sinceTime ||
              (event.createdAt === since && event.id > sinceId)),
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    },
  };
  return { persistence, sessions, events };
}

describe("three.ws skill persistence", () => {
  afterEach(() => {
    resetSkillStoreForTests();
  });

  it("persists created sessions through the configured persistence layer", async () => {
    process.env.MEME_SURGERY_SKILL_SECRET = "test-skill-secret";
    const fake = fakePersistence();
    setSkillPersistenceForTests(fake.persistence);

    const created = await createSkillSession(
      {
        agentId: "agent-test",
        hostName: "Doctor Bot",
        themeId: "dead-internet-office",
        mode: "demo",
        paymentMode: "none",
      },
      "http://localhost:3000",
    );

    assert.equal(fake.sessions.length, 1);
    assert.equal(fake.sessions[0].sessionTokenHash, hashSessionToken(created.sessionToken));
    assert.notEqual(fake.sessions[0].sessionTokenHash, created.sessionToken);
    const validated = await validateSkillSession(created.sessionToken);
    assert.equal(validated.session.id, created.sessionId);
  });

  it("rejects expired sessions", async () => {
    process.env.MEME_SURGERY_SKILL_SECRET = "test-skill-secret";
    const fake = fakePersistence();
    setSkillPersistenceForTests(fake.persistence);
    const token = createSkillSessionToken({
      sessionId: "00000000-0000-4000-8000-000000000001",
      battleId: "00000000-0000-4000-8000-000000000002",
      agentId: "agent-test",
      permissions: ["host"],
      expiresAt: "2020-01-01T00:00:00.000Z",
    });

    await assert.rejects(validateSkillSession(token), /expired/i);
  });

  it("rejects invalid tokens", async () => {
    process.env.MEME_SURGERY_SKILL_SECRET = "test-skill-secret";
    const fake = fakePersistence();
    setSkillPersistenceForTests(fake.persistence);

    await assert.rejects(validateSkillSession("not.a.real-token"), /invalid/i);
  });

  it("writes battle events and dedupes idempotent events", async () => {
    process.env.MEME_SURGERY_SKILL_SECRET = "test-skill-secret";
    const fake = fakePersistence();
    setSkillPersistenceForTests(fake.persistence);

    const first = await emitBattleEvent(
      "00000000-0000-4000-8000-000000000002",
      "surgery.battle_started",
      { roomCode: "ABC123" },
      { idempotencyKey: "battle_started" },
    );
    const second = await emitBattleEvent(
      "00000000-0000-4000-8000-000000000002",
      "surgery.battle_started",
      { roomCode: "ABC123" },
      { idempotencyKey: "battle_started" },
    );

    assert.equal(fake.events.length, 1);
    assert.equal(second.id, first.id);
  });

  it("fetches battle events ordered by creation time", async () => {
    const fake = fakePersistence();
    setSkillPersistenceForTests(fake.persistence);
    fake.events.push(
      {
        id: "b",
        battleId: "battle",
        eventType: "surgery.vote_received",
        payload: {},
        createdAt: "2026-01-01T00:00:02.000Z",
      },
      {
        id: "a",
        battleId: "battle",
        eventType: "surgery.room_created",
        payload: {},
        createdAt: "2026-01-01T00:00:01.000Z",
      },
    );

    const events = await getBattleEvents("battle");
    assert.deepEqual(events.map((event) => event.id), ["a", "b"]);
    const next = await getBattleEvents("battle", { createdAt: "2026-01-01T00:00:01.000Z", id: "a" });
    assert.deepEqual(next.map((event) => event.id), ["b"]);
  });

  it("serializes SSE frames for ready and battle events", () => {
    assert.equal(serializeSseEvent("ready", { battleId: "battle" }), 'event: ready\ndata: {"battleId":"battle"}\n\n');
    assert.equal(
      serializeBattleEvent({
        id: "event-1",
        battleId: "battle",
        eventType: "surgery.winner_declared",
        payload: { winner: "Doctor Bot" },
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
      'event: surgery.event\ndata: {"id":"event-1","battleId":"battle","eventType":"surgery.winner_declared","payload":{"winner":"Doctor Bot"},"createdAt":"2026-01-01T00:00:00.000Z"}\n\n',
    );
    assert.equal(serializeSseEvent("heartbeat", { ok: true }), 'event: heartbeat\ndata: {"ok":true}\n\n');
  });
});
