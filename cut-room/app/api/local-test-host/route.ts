import { NextResponse } from "next/server";
import { validateSkillAlphaEnv } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  devAddFakePlayers,
  devForceAdvanceBattle,
  devResetTestBattle,
  devSubmitDummyEntries,
  devSubmitRandomVotes,
} from "@/lib/integrations/threews/skill-service";

const MATERIAL_BUCKET = "meme-surgery-assets";

function enabled() {
  return process.env.NODE_ENV !== "production" || process.env.DEV_TOOLS_ENABLED === "true";
}

function guard() {
  if (enabled()) return null;
  return NextResponse.json({ error: "Local Test Host is disabled in production." }, { status: 404 });
}

async function storageBucketAvailable() {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { data, error } = await supabase.storage.getBucket(MATERIAL_BUCKET);
  return !error && Boolean(data);
}

export async function GET() {
  const blocked = guard();
  if (blocked) return blocked;
  const env = validateSkillAlphaEnv();
  return NextResponse.json({
    enabled: true,
    nodeEnv: process.env.NODE_ENV ?? "development",
    supabaseConnected: env.hasSupabaseAdmin,
    skillSecretPresent: env.hasSkillSecret,
    usingDevMemoryFallback: env.isMemoryFallback,
    storageBucketAvailable: await storageBucketAvailable(),
    missing: env.missing,
  });
}

export async function POST(request: Request) {
  const blocked = guard();
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    battleId?: string;
    count?: number;
  } | null;
  if (!body?.action) return NextResponse.json({ error: "action is required." }, { status: 400 });
  if (!body.battleId) return NextResponse.json({ error: "battleId is required." }, { status: 400 });

  try {
    if (body.action === "add-fake-player") {
      return NextResponse.json(await devAddFakePlayers(body.battleId, body.count ?? 1));
    }
    if (body.action === "add-four-fake-players") {
      return NextResponse.json(await devAddFakePlayers(body.battleId, 4));
    }
    if (body.action === "submit-dummy-entries") {
      return NextResponse.json(await devSubmitDummyEntries(body.battleId));
    }
    if (body.action === "submit-random-votes") {
      return NextResponse.json(await devSubmitRandomVotes(body.battleId));
    }
    if (body.action === "force-advance") {
      return NextResponse.json(await devForceAdvanceBattle(body.battleId));
    }
    if (body.action === "reset-test-battle") {
      return NextResponse.json(await devResetTestBattle(body.battleId));
    }
    return NextResponse.json({ error: "Unknown local test action." }, { status: 400 });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Local test action failed." },
      { status: 400 },
    );
  }
}
