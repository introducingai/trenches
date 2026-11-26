import { NextResponse } from "next/server";
import { loadSharedBundle, submitSharedEntry } from "@/lib/server/shared-game";
import type { CanvasScene } from "@/lib/game/types";

type Params = Promise<{ roomId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  try {
    const roomId = (await params).roomId;
    const body = await request.json() as { scene?: CanvasScene; image?: string };
    const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!seatToken || !body.scene || !body.image) throw new Error("Submission is incomplete.");
    await submitSharedEntry(roomId, seatToken, body.scene, body.image);
    return NextResponse.json(await loadSharedBundle(roomId));
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not submit meme." }, { status: 400 });
  }
}
