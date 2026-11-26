import { NextResponse } from "next/server";
import { forceSharedRoomPhase, loadSharedBundle, rematchSharedRoom, setSharedReady, startSharedRoom } from "@/lib/server/shared-game";

type Params = Promise<{ roomId: string }>;
type Action = "start" | "ready" | "extend" | "end" | "end-voting" | "rematch";

export async function POST(request: Request, { params }: { params: Params }) {
  try {
    const roomId = (await params).roomId;
    const body = await request.json() as { action?: Action; ready?: boolean };
    const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!seatToken || !body.action) throw new Error("Room action is incomplete.");
    if (body.action === "start") await startSharedRoom(roomId, seatToken);
    else if (body.action === "ready") await setSharedReady(roomId, seatToken, body.ready !== false);
    else if (body.action === "rematch") await rematchSharedRoom(roomId, seatToken);
    else await forceSharedRoomPhase(roomId, seatToken, body.action);
    return NextResponse.json(await loadSharedBundle(roomId));
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not change phase." }, { status: 400 });
  }
}
