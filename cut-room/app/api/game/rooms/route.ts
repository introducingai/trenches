import { NextResponse } from "next/server";
import { createSharedRoom, listSharedBundles } from "@/lib/server/shared-game";
import type { CreateBattleInput, GuestUser } from "@/lib/game/types";

export async function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status") === "finished" ? "finished" : "open";
  return NextResponse.json(await listSharedBundles(status));
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { input?: CreateBattleInput; user?: GuestUser };
    if (!body.input || !body.user?.id || !body.user.displayName) throw new Error("Room setup is incomplete.");
    return NextResponse.json(await createSharedRoom(body.input, body.user), { status: 201 });
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Room creation failed." }, { status: 400 });
  }
}
