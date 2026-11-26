import { NextResponse } from "next/server";
import { recordSharedDevnetSettlement, recordSharedDevnetStake } from "@/lib/server/shared-game";

type Params = Promise<{ roomId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  try {
    const roomId = (await params).roomId;
    const seatToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const body = await request.json() as {
      action?: "stake" | "settle";
      walletAddress?: string;
      txSignature?: string;
      rawTransaction?: string;
    };
    if (!seatToken || !body.action || !body.txSignature) throw new Error("Economy action is incomplete.");
    const bundle = body.action === "stake"
      ? await recordSharedDevnetStake(roomId, seatToken, { walletAddress: body.walletAddress ?? "", txSignature: body.txSignature, rawTransaction: body.rawTransaction })
      : await recordSharedDevnetSettlement(roomId, seatToken, body.txSignature, body.rawTransaction);
    return NextResponse.json(bundle);
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Devnet economy action failed." }, { status: 400 });
  }
}
