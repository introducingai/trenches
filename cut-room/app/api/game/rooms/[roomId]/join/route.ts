import { NextResponse } from "next/server";
import { joinSharedRoom } from "@/lib/server/shared-game";
import type { GuestUser } from "@/lib/game/types";

type Params = Promise<{ roomId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  try {
    const user = await request.json() as GuestUser;
    if (!user.id || !user.displayName) throw new Error("Choose a player name first.");
    return NextResponse.json(await joinSharedRoom((await params).roomId, user));
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not join room." }, { status: 400 });
  }
}
