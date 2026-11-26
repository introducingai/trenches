"use client";

import { useEffect, useRef, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";

type CreatedSession = {
  sessionId: string;
  battleId: string;
  sessionToken: string;
  embedUrl: string;
  status: string;
  themeTitle: string;
  prompt: string;
};

type EventLogEntry = {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
};

type HostState = {
  line: string;
  animationCue: string;
};

export function ThreeWsDemoClient() {
  const [session, setSession] = useState<CreatedSession | null>(null);
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [host, setHost] = useState<HostState>({
    line: "Agent ready. Waiting for a patient.",
    animationCue: "idle",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memoryMode, setMemoryMode] = useState(false);
  const eventIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/skills/meme-surgery/env")
      .then((response) => response.json())
      .then((status) => setMemoryMode(Boolean(status.isMemoryFallback)))
      .catch(() => setMemoryMode(false));
  }, []);

  async function narrate(eventType: string, payload: Record<string, unknown>) {
    const response = await fetch("/api/skills/meme-surgery/narrate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ eventType, payload, hostPersonality: "ritual arcade surgeon" }),
    });
    const data = await response.json();
    if (response.ok) setHost(data);
  }

  async function createHostedSurgery() {
    setBusy(true);
    setError(null);
    setEvents([]);
    eventIds.current = new Set();
    try {
      const response = await fetch("/api/skills/meme-surgery/create-session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agentId: "threews-demo-agent",
          hostName: "Doctor Bot",
          themeId: "dead-internet-office",
          mode: "demo",
          paymentMode: "x402_placeholder",
          maxPlayers: 4,
          durationSeconds: 90,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create hosted surgery.");
      setSession(data);
      setHost({ line: "Operating theater initialized.", animationCue: "wave" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create hosted surgery.");
    } finally {
      setBusy(false);
    }
  }

  async function startBattle() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/skills/meme-surgery/rooms/${session.battleId}/start`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionToken: session.sessionToken }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not start hosted battle.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start hosted battle.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!session) return;
    const source = new EventSource(`/api/skills/meme-surgery/rooms/${session.battleId}/events`);
    source.onmessage = (message) => {
      const event = JSON.parse(message.data) as EventLogEntry;
      if (!event.id || eventIds.current.has(event.id)) return;
      eventIds.current.add(event.id);
      setEvents((current) => [event, ...current].slice(0, 40));
      void narrate(event.eventType, event.payload);
    };
    source.addEventListener("ready", () => undefined);
    source.addEventListener("heartbeat", () => undefined);
    source.addEventListener("surgery.event", (message) => {
      const event = JSON.parse((message as MessageEvent).data) as EventLogEntry;
      if (!event.id || eventIds.current.has(event.id)) return;
      eventIds.current.add(event.id);
      setEvents((current) => [event, ...current].slice(0, 40));
      void narrate(event.eventType, event.payload);
    });
    [
      "surgery.room_created",
      "surgery.player_joined",
      "surgery.battle_started",
      "surgery.mutation_revealed",
      "surgery.voting_started",
      "surgery.results_revealed",
      "surgery.winner_declared",
    ].forEach((type) => {
      source.addEventListener(type, (message) => {
        const event = JSON.parse((message as MessageEvent).data) as EventLogEntry;
        if (!event.id || eventIds.current.has(event.id)) return;
        eventIds.current.add(event.id);
        setEvents((current) => [event, ...current].slice(0, 40));
        void narrate(event.eventType, event.payload);
      });
    });
    return () => source.close();
  }, [session]);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">three.ws Skill Alpha</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Agent Hosted Surgery Demo</h1>
          <p className="mt-3 text-sm text-muted">Create a signed session, embed the battle, stream events, and narrate the damage.</p>
        </div>
        <StatusLamp active label="local skill api" />
      </header>
      {memoryMode ? (
        <p className="mb-5 border border-gold/50 bg-gold/10 p-3 text-xs font-bold uppercase tracking-[0.14em] text-gold">
          DEV MEMORY MODE: sessions/events will reset on reload/server restart.
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
        <Panel label="Simulated Agent Host">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex size-14 items-center justify-center border border-alert/60 bg-alert/10 text-alert shadow-pulse">
              AI
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-bone">Doctor Bot</p>
              <p className="text-[10px] uppercase tracking-[0.13em] text-muted">animation // {host.animationCue}</p>
            </div>
          </div>
          <div className="mb-4 border border-blood/40 bg-theater p-4">
            <p className="text-sm leading-relaxed text-bone">{host.line}</p>
          </div>
          <div className="space-y-2">
            <ArcadeButton className="w-full px-3 py-2" disabled={busy} onClick={createHostedSurgery} type="button">
              {busy ? "Creating..." : "Create Hosted Surgery"}
            </ArcadeButton>
            <ArcadeButton className="w-full px-3 py-2" disabled={busy || !session} onClick={startBattle} type="button" variant="secondary">
              Start Battle
            </ArcadeButton>
          </div>
          {session ? (
            <div className="mt-4 space-y-2 text-[10px] uppercase tracking-[0.12em] text-muted">
              <p>Session // {session.sessionId.slice(0, 8)}</p>
              <p>Battle // {session.battleId.slice(0, 8)}</p>
              <p>Theme // {session.themeTitle}</p>
            </div>
          ) : null}
          {error ? <p className="mt-4 border border-alert/50 bg-alert/10 p-3 text-xs text-alert">{error}</p> : null}
        </Panel>

        <div className="space-y-4">
          <Panel label="Embedded Skill Surface">
            {session ? (
              <iframe
                className="h-[610px] w-full border border-blood/50 bg-theater"
                src={session.embedUrl}
                title="Meme Surgery three.ws embed"
              />
            ) : (
              <p className="border border-dashed border-blood/40 p-8 text-center text-xs uppercase tracking-[0.15em] text-muted">
                Create a hosted surgery to load /surgery/embed?sessionToken=...
              </p>
            )}
          </Panel>
          <Panel label="Live Event Log">
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {events.map((event) => (
                <div className="border border-blood/35 bg-theater p-3" key={event.id}>
                  <p className="text-xs font-bold uppercase tracking-[0.13em] text-alert">{event.eventType}</p>
                  <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">{event.createdAt}</p>
                </div>
              ))}
              {!events.length ? (
                <p className="border border-dashed border-blood/35 p-4 text-xs uppercase tracking-[0.14em] text-muted">
                  Event stream waiting for a hosted session.
                </p>
              ) : null}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
