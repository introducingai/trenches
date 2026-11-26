import { NextResponse } from "next/server";
import { resultsForBattle } from "@/lib/integrations/threews/skill-service";

type Params = Promise<{ battleId: string }>;

export async function GET(request: Request, { params }: { params: Params }) {
  try {
    const results = await resultsForBattle((await params).battleId, new URL(request.url).origin);
    if (!results) return NextResponse.json({ error: "Battle is not finished yet." }, { status: 409 });
    return NextResponse.json(results);
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Battle not found." },
      { status: 404 },
    );
  }
}
