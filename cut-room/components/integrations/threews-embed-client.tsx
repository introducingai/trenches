"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import type { BattleStatus } from "@/lib/game/types";
import type { ThreeWsEmbedMode, ThreeWsPaymentMode } from "@/lib/integrations/threews/types";

type SkillSessionConfig = {
  sessionId: string;
  agentId: string;
  hostName: string;
  battleId: string;
  mode: ThreeWsEmbedMode;
  paymentMode: ThreeWsPaymentMode;
  permissions: string[];
  expiresAt: string;
};

type SkillRoomStatus = {
  battleId: string;
  roomCode: string;
  status: BattleStatus;
  phase: BattleStatus;
  players: { id: string; displayName: string }[];
  maxPlayers: number;
  theme: { id: string; title: string; slug: string };
  prompt: string;
  startsAt: string | null;
  endsAt: string | null;
  mutationRule: string | null;
  submissionsCount: number;
  votesCount: number;
};

function paymentLabel(paymentMode: ThreeWsPaymentMode) {
  if (paymentMode === "credits") return "Credits";
  if (paymentMode === "x402_placeholder") return "x402 placeholder";
  return "No payment";
}

function phaseLink(battleId: string) {
  return `/battle/${battleId}`;
}

function PaymentNotice({ paymentMode }: { paymentMode: ThreeWsPaymentMode }) {
  if (paymentMode !== "x402_placeholder") {
    return (
      <p className="text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
        Payment mode {"//"} {paymentLabel(paymentMode)}. No real money movement is enabled.
      </p>
    );
  }
  return (
    <div className="space-y-1 border border-gold/45 bg-gold/10 p-3 text-[10px] uppercase leading-relaxed tracking-[0.13em] text-gold">
      <p>x402 payments disabled in dev</p>
      <p>Future: pay entry fee in USDC</p>
      <p>Future: host receives skill revenue</p>
    </div>
  );
}

export function ThreeWsEmbedClient({ sessionToken }: { sessionToken: string }) {
  const [session, setSession] = useState<SkillSessionConfig | null>(null);
  const [status, setStatus] = useState<SkillRoomStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    const response = await fetch(`/api/skills/meme-surgery/session/${encodeURIComponent(sessionToken)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Session unavailable.");
    setSession(data);
    return data as SkillSessionConfig;
  }, [sessionToken]);

  const loadStatus = useCallback(async (battleId: string) => {
    const response = await fetch(`/api/skills/meme-surgery/rooms/${battleId}/status`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Battle status unavailable.");
    setStatus(data);
  }, []);

  useEffect(() => {
    loadSession()
      .then((config) => loadStatus(config.battleId))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Embed session failed."));
  }, [loadSession, loadStatus]);

  useEffect(() => {
    if (!session?.battleId) return;
    const interval = window.setInterval(() => {
      void loadStatus(session.battleId).catch((cause) =>
        setError(cause instanceof Error ? cause.message : "Battle status unavailable."),
      );
    }, 3000);
    return () => window.clearInterval(interval);
  }, [loadStatus, session?.battleId]);

  async function startBattle() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/skills/meme-surgery/rooms/${session.battleId}/start`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionToken }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not start battle.");
      await loadStatus(session.battleId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start battle.");
    } finally {
      setBusy(false);
    }
  }

  if (error && !session) {
    return (
      <div className="min-h-screen bg-theater/60 p-4">
        <Panel label="Embed Session Error">
          <p className="text-sm text-alert">{error}</p>
        </Panel>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-theater/40 p-3 text-bone">
      <section className="mx-auto max-w-4xl border border-blood/60 bg-panel/95 shadow-terminal">
        <header className="border-b border-blood/40 bg-theater/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center border border-alert/50 bg-alert/10 text-xs text-alert">
                AI
              </div>
              <div>
                <p className="machine-label text-alert">three.ws Agent Host</p>
                <h1 className="text-lg font-bold uppercase tracking-[0.14em]">
                  {session?.hostName ?? "Loading Host"}
                </h1>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusLamp active label={session?.mode ?? "demo"} />
              <StatusLamp active label={session ? paymentLabel(session.paymentMode) : "payment"} />
            </div>
          </div>
          <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-muted">
            Agent {session?.agentId ?? "..."} {"//"} Session {session?.sessionId.slice(0, 8) ?? "..."}
          </p>
        </header>

        <div className="grid gap-3 p-3 md:grid-cols-[1fr_0.85fr]">
          <Panel label="Embedded Battle Console">
            <div className="mb-4 flex flex-wrap gap-2">
              <StatusLamp active={Boolean(status)} label={status?.phase ?? "loading"} />
              <StatusLamp active={Boolean(status)} label={status?.theme.title ?? "theme"} />
            </div>
            <p className="mb-4 text-xs leading-relaxed text-muted">
              {status?.prompt ?? "Loading hosted surgery prompt..."}
            </p>
            <div className="flex flex-wrap gap-2">
              <ArcadeButton
                className="px-3 py-2"
                disabled={busy || !session || status?.phase !== "waiting"}
                onClick={startBattle}
                type="button"
              >
                {busy ? "Starting..." : "Start Battle"}
              </ArcadeButton>
              {status ? (
                <Link
                  className="pixel-edge inline-flex items-center justify-center border border-blood/50 bg-transparent px-3 py-2 text-xs font-bold uppercase tracking-[0.2em] text-muted transition hover:border-blood hover:text-bone"
                  href={phaseLink(status.battleId)}
                >
                  Open Full Room
                </Link>
              ) : null}
            </div>
            {error ? <p className="mt-4 border border-alert/50 bg-alert/10 p-3 text-xs text-alert">{error}</p> : null}
          </Panel>

          <Panel label="Room Status">
            {status ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                  <span className="border border-blood/35 p-2">Room {"//"} {status.roomCode}</span>
                  <span className="border border-blood/35 p-2">Players {"//"} {status.players.length}/{status.maxPlayers}</span>
                  <span className="border border-blood/35 p-2">Submits {"//"} {status.submissionsCount}</span>
                  <span className="border border-blood/35 p-2">Votes {"//"} {status.votesCount}</span>
                </div>
                <div className="space-y-1">
                  {status.players.map((player) => (
                    <p className="border border-blood/30 bg-theater px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-muted" key={player.id}>
                      {player.displayName}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <p className="border border-dashed border-blood/40 p-4 text-xs uppercase tracking-[0.14em] text-muted">
                Loading room telemetry...
              </p>
            )}
          </Panel>

          <Panel label="Payment">
            <PaymentNotice paymentMode={session?.paymentMode ?? "none"} />
          </Panel>

          <Panel label="Mutation Channel">
            <p className="text-xs uppercase leading-relaxed tracking-[0.13em] text-muted">
              {status?.mutationRule ?? "Mutation sealed until the host clock opens it."}
            </p>
          </Panel>
        </div>
      </section>
    </div>
  );
}
