import { NextResponse } from "next/server";
import { loadSharedBundle, sharedViewerUserId, updateSharedRoomSettings } from "@/lib/server/shared-game";

type Params = Promise<{ roomId: string }>;

export async function GET(request: Request, { params }: { params: Params }) {
  const roomId = (await params).roomId;
  const bundle = await loadSharedBundle(roomId);
  const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const viewerUserId = bundle ? await sharedViewerUserId(bundle.battle.id, seatToken) : null;
  return bundle
    ? NextResponse.json({ ...bundle, viewerUserId }, { headers: { "Cache-Control": "no-store" } })
    : NextResponse.json({ error: "Room not found." }, { status: 404 });
}

export async function PATCH(request: Request, { params }: { params: Params }) {
  try {
    const body = await request.json() as { settings?: Record<string, unknown> };
    const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!seatToken) throw new Error("Host seat is missing.");
    await updateSharedRoomSettings((await params).roomId, seatToken, body.settings ?? {});
    return NextResponse.json(await loadSharedBundle((await params).roomId));
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Could not update room." }, { status: 400 });
  }
}
