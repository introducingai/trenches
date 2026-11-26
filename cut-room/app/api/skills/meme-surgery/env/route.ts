import { NextResponse } from "next/server";
import { validateSkillAlphaEnv } from "@/lib/env";

export async function GET() {
  const status = validateSkillAlphaEnv();
  return NextResponse.json({
    isMemoryFallback: status.isMemoryFallback,
    missing: status.missing,
    hasSupabaseAdmin: status.hasSupabaseAdmin,
    hasSkillSecret: status.hasSkillSecret,
    serviceKeyName: status.serviceKeyName,
  });
}
