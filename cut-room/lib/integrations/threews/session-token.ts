import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getSkillAlphaSecret } from "@/lib/supabase/admin";

export type SkillSessionTokenPayload = {
  sessionId: string;
  battleId: string;
  agentId: string;
  permissions: string[];
  expiresAt: string;
};

const encoder = new TextEncoder();

function base64Url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function sign(data: string) {
  return createHmac("sha256", getSkillAlphaSecret()).update(data).digest("base64url");
}

export function createSkillSessionToken(payload: SkillSessionTokenPayload) {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT", kid: "meme-surgery-skill-alpha" }));
  const nonce = randomBytes(12).toString("base64url");
  const body = base64Url(JSON.stringify({ ...payload, nonce }));
  const unsigned = `${header}.${body}`;
  return `${unsigned}.${sign(unsigned)}`;
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function verifySkillSessionToken(token: string): SkillSessionTokenPayload {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid session token.");
  const [header, body, signature] = parts;
  const unsigned = `${header}.${body}`;
  const expected = sign(unsigned);
  const actualBytes = encoder.encode(signature);
  const expectedBytes = encoder.encode(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    throw new Error("Invalid session token signature.");
  }
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SkillSessionTokenPayload & {
    nonce?: string;
  };
  if (new Date(payload.expiresAt).getTime() <= Date.now()) throw new Error("Session token expired.");
  return {
    sessionId: payload.sessionId,
    battleId: payload.battleId,
    agentId: payload.agentId,
    permissions: payload.permissions,
    expiresAt: payload.expiresAt,
  };
}
