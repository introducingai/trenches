import { NextResponse } from "next/server";
import { solanaRpc } from "@/lib/solana/rpc";

type Version = { "feature-set"?: number; "solana-core"?: string };

export async function GET() {
  try {
    const [health, version, slot] = await Promise.all([
      solanaRpc<string>("getHealth"),
      solanaRpc<Version>("getVersion"),
      solanaRpc<number>("getSlot", [{ commitment: "confirmed" }]),
    ]);

    return NextResponse.json({
      cluster: "devnet",
      health,
      slot,
      version: version["solana-core"] ?? "unknown",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    return NextResponse.json({
      cluster: "devnet",
      error: cause instanceof Error ? cause.message : "Solana devnet is unavailable.",
      health: "unavailable",
    }, { headers: { "Cache-Control": "no-store" }, status: 503 });
  }
}

