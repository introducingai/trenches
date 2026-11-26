import { NextResponse } from "next/server";
import { generateHostLine } from "@/lib/integrations/threews/narration";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    eventType?: string;
    payload?: Record<string, unknown>;
    hostPersonality?: string;
  } | null;
  if (!body?.eventType) return NextResponse.json({ error: "eventType is required." }, { status: 400 });
  return NextResponse.json(generateHostLine(body.eventType, body.payload, body.hostPersonality));
}
