import { NextResponse } from "next/server";
import { statusForBattle } from "@/lib/integrations/threews/skill-service";

type Params = Promise<{ battleId: string }>;

export async function GET(_: Request, { params }: { params: Params }) {
  try {
    return NextResponse.json(await statusForBattle((await params).battleId));
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Battle not found." },
      { status: 404 },
    );
  }
}
