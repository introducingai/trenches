import { NextResponse } from "next/server";
import { createSkillSession, type CreateSkillSessionInput } from "@/lib/integrations/threews/skill-service";

const modes = ["demo", "casual", "ranked"];
const paymentModes = ["none", "credits", "x402_placeholder"];

function invalid(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Partial<CreateSkillSessionInput> | null;
  if (!body) return invalid("Expected JSON body.");
  if (!body.agentId || !body.hostName) return invalid("agentId and hostName are required.");
  if (body.agentId.length > 120) return invalid("agentId must be 120 characters or fewer.");
  if (body.hostName.trim().length < 2 || body.hostName.trim().length > 40) {
    return invalid("hostName must be between 2 and 40 characters.");
  }
  if (!body.mode || !modes.includes(body.mode)) return invalid("mode must be demo, casual, or ranked.");
  if (!body.paymentMode || !paymentModes.includes(body.paymentMode)) {
    return invalid("paymentMode must be none, credits, or x402_placeholder.");
  }

  try {
    const origin = new URL(request.url).origin;
    const session = await createSkillSession(body as CreateSkillSessionInput, origin);
    return NextResponse.json(session);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Could not create skill session.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("battleId") ? 404 : 500 },
    );
  }
}
