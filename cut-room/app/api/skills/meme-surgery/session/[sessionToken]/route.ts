import { NextResponse } from "next/server";
import { validateSkillSession } from "@/lib/integrations/threews/skill-service";

type Params = Promise<{ sessionToken: string }>;

export async function GET(_: Request, { params }: { params: Params }) {
  try {
    const { session } = await validateSkillSession(decodeURIComponent((await params).sessionToken));
    return NextResponse.json({
      sessionId: session.id,
      agentId: session.agentId,
      hostName: session.hostName,
      battleId: session.battleId,
      mode: session.mode,
      paymentMode: session.paymentMode,
      permissions: session.permissions,
      expiresAt: session.expiresAt,
    });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Invalid skill session." },
      { status: cause instanceof Error && "statusCode" in cause ? Number(cause.statusCode) : 401 },
    );
  }
}
