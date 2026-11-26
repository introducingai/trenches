import { NextResponse } from "next/server";
import { isLikelySolanaAddress, solanaRpc } from "@/lib/solana/rpc";

type BalanceResult = { context: { slot: number }; value: number };

export async function GET(request: Request) {
  const address = new URL(request.url).searchParams.get("address")?.trim() ?? "";
  if (!isLikelySolanaAddress(address)) {
    return NextResponse.json({ error: "Enter a valid base58 Solana address." }, { status: 400 });
  }

  try {
    const balance = await solanaRpc<BalanceResult>("getBalance", [address, { commitment: "confirmed" }]);
    return NextResponse.json({
      address,
      cluster: "devnet",
      explorerUrl: `https://explorer.solana.com/address/${address}?cluster=devnet`,
      lamports: balance.value,
      slot: balance.context.slot,
      sol: balance.value / 1_000_000_000,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    return NextResponse.json({
      error: cause instanceof Error ? cause.message : "Could not read this devnet account.",
    }, { status: 502 });
  }
}

