import { NextResponse } from "next/server";
import { castSharedBallot, loadSharedBundle } from "@/lib/server/shared-game";
import type { Medal } from "@/lib/game/types";

type Params = Promise<{ roomId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  try {
    const roomId = (await params).roomId;
    const body = await request.json() as { choices?: Partial<Record<Medal, string>> };
    const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!seatToken || !body.choices) throw new Error("Ballot is incomplete.");
    await castSharedBallot(roomId, seatToken, body.choices);
    return NextResponse.json(await loadSharedBundle(roomId));
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not submit ballot." }, { status: 400 });
  }
}
