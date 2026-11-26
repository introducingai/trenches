import { NextResponse } from "next/server";
import { startSkillBattle } from "@/lib/integrations/threews/skill-service";

type Params = Promise<{ battleId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  const body = (await request.json().catch(() => null)) as { sessionToken?: string } | null;
  if (!body?.sessionToken) return NextResponse.json({ error: "sessionToken is required." }, { status: 400 });
  try {
    const bundle = await startSkillBattle((await params).battleId, body.sessionToken);
    return NextResponse.json({
      battleId: bundle.battle.id,
      status: bundle.battle.status,
      startsAt: bundle.battle.startsAt,
      mutationRevealsAt: bundle.battle.mutationRevealsAt,
      endsAt: bundle.battle.endsAt,
    });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Could not start battle.";
    return NextResponse.json(
      { error: message },
      {
        status: cause instanceof Error && "statusCode" in cause
          ? Number(cause.statusCode)
          : message.includes("Battle not found")
            ? 404
            : 400,
      },
    );
  }
}
