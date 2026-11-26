import { NextResponse } from "next/server";
import { postSharedMessage } from "@/lib/server/shared-game";

type Params = Promise<{ roomId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  try {
    const roomId = (await params).roomId;
    const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const body = await request.json() as { body?: string };
    if (!seatToken) throw new Error("Join this room before using chat.");
    return NextResponse.json(await postSharedMessage(roomId, seatToken, body.body ?? ""));
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Could not send message." },
      { status: 400 },
    );
  }
}
