import { NextResponse } from "next/server";
import { loadSharedDraft, saveSharedDraft } from "@/lib/server/shared-game";
import type { CanvasScene } from "@/lib/game/types";

type Params = Promise<{ roomId: string }>;

function seatToken(request: Request) {
  return request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
}

export async function GET(request: Request, { params }: { params: Params }) {
  try {
    const token = seatToken(request);
    if (!token) throw new Error("Room seat is missing.");
    return NextResponse.json(await loadSharedDraft((await params).roomId, token), { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not restore draft." }, { status: 400 });
  }
}

export async function PUT(request: Request, { params }: { params: Params }) {
  try {
    const token = seatToken(request);
    const body = await request.json() as { scene?: CanvasScene; image?: string; expectedRoundId?: string };
    if (!token || !body.scene || !body.image) throw new Error("Draft is incomplete.");
    await saveSharedDraft((await params).roomId, token, body.scene, body.image, body.expectedRoundId);
    return NextResponse.json({ saved: true });
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not save draft." }, { status: 400 });
  }
}
