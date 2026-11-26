const DEFAULT_DEVNET_RPC = "https://api.devnet.solana.com";

type RpcEnvelope<T> = {
  error?: { code: number; message: string };
  result?: T;
};

export function solanaDevnetRpcUrl() {
  return process.env.SOLANA_DEVNET_RPC_URL || DEFAULT_DEVNET_RPC;
}

export async function solanaRpc<T>(method: string, params: unknown[] = []): Promise<T> {
  const response = await fetch(solanaDevnetRpcUrl(), {
    body: JSON.stringify({ id: "meme-surgery", jsonrpc: "2.0", method, params }),
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    method: "POST",
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) throw new Error(`Solana RPC returned HTTP ${response.status}.`);
  const payload = await response.json() as RpcEnvelope<T>;
  if (payload.error) throw new Error(payload.error.message);
  if (typeof payload.result === "undefined") throw new Error("Solana RPC returned no result.");
  return payload.result;
}

export function isLikelySolanaAddress(value: string) {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
}
