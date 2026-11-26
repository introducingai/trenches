"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KitLabClient } from "@/components/game/kit-lab-client";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { getThemes } from "@/lib/game/material-bank";
import type { Theme } from "@/lib/game/types";

type CreatedSession = {
  sessionId: string;
  battleId: string;
  sessionToken: string;
  embedUrl: string;
  status: string;
  themeTitle: string;
  prompt: string;
};

type EnvStatus = {
  supabaseConnected: boolean;
  skillSecretPresent: boolean;
  storageBucketAvailable: boolean;
  usingDevMemoryFallback: boolean;
  missing: string[];
};

type EventLogEntry = {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
};

type HostLine = {
  line: string;
  animationCue: string;
};

type RoomStatus = Record<string, unknown>;

const modes = [
  { label: "demo", value: "demo" },
  { label: "casual", value: "casual" },
  { label: "ranked credits placeholder", value: "ranked" },
] as const;

const payments = [
  { label: "none", value: "none", disabled: false },
  { label: "credits", value: "credits", disabled: false },
  { label: "x402 placeholder disabled", value: "x402_placeholder", disabled: true },
] as const;

function localAction(action: string, battleId: string, count?: number) {
  return fetch("/api/local-test-host", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, battleId, count }),
  }).then(async (response) => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? `${action} failed.`);
    return data;
  });
}

function PrettyJson({ value }: { value: unknown }) {
  return (
    <pre className="max-h-[430px] overflow-auto border border-blood/35 bg-theater p-3 text-[10px] leading-relaxed text-muted">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function LocalTestHostClient() {
  const [env, setEnv] = useState<EnvStatus | null>(null);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [themeId, setThemeId] = useState("");
  const [mode, setMode] = useState<(typeof modes)[number]["value"]>("demo");
  const [paymentMode, setPaymentMode] = useState<(typeof payments)[number]["value"]>("none");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [durationSeconds, setDurationSeconds] = useState(45);
  const [hostName, setHostName] = useState("TEST_HOST_Operator");
  const [session, setSession] = useState<CreatedSession | null>(null);
  const [status, setStatus] = useState<RoomStatus | null>(null);
  const [results, setResults] = useState<unknown>(null);
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [sseStatus, setSseStatus] = useState("disconnected");
  const [host, setHost] = useState<HostLine>({ line: "Local Test Host online. Awaiting bad decisions.", animationCue: "idle" });
  const [activeTab, setActiveTab] = useState<"embed" | "kit-lab" | "results">("embed");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventIds = useRef<Set<string>>(new Set());
  const lastEvent = events[0];
  const selectedTheme = useMemo(() => themes.find((theme) => theme.id === themeId), [themes, themeId]);

  useEffect(() => {
    fetch("/api/local-test-host")
      .then((response) => response.json())
      .then(setEnv)
      .catch(() => setEnv(null));
    getThemes()
      .then((loaded) => {
        setThemes(loaded);
        setThemeId((current) => current || loaded[0]?.id || "dead-internet-office");
      })
      .catch(() => setThemeId("dead-internet-office"));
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

  async function createSession() {
    setBusy(true);
    setError(null);
    setResults(null);
    setEvents([]);
    eventIds.current = new Set();
    try {
      const response = await fetch("/api/skills/meme-surgery/create-session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agentId: "local-test-host-agent",
          hostName: hostName.startsWith("TEST_HOST_") ? hostName : `TEST_HOST_${hostName}`,
          themeId,
          mode,
          paymentMode,
          maxPlayers,
          durationSeconds,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create skill session.");
      setSession(data);
      setActiveTab("embed");
      setHost({ line: "Operating theater initialized.", animationCue: "wave" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create session.");
    } finally {
      setBusy(false);
    }
  }

  const refreshStatus = useCallback(async () => {
    if (!session) return;
    const response = await fetch(`/api/skills/meme-surgery/rooms/${session.battleId}/status`);
    if (response.ok) setStatus(await response.json());
    const resultResponse = await fetch(`/api/skills/meme-surgery/rooms/${session.battleId}/results`);
    if (resultResponse.ok) setResults(await resultResponse.json());
  }, [session]);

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
      if (!response.ok) throw new Error(data.error ?? "Could not start battle.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start battle.");
    } finally {
      setBusy(false);
    }
  }

  async function runAction(action: string, count?: number) {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      await localAction(action, session.battleId, count);
      await refreshStatus();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `${action} failed.`);
    } finally {
      setBusy(false);
    }
  }

  async function resetBattle() {
    if (!session) return;
    if (!window.confirm("Reset this TEST_HOST_ battle and clear the embed?")) return;
    await runAction("reset-test-battle");
    setSession(null);
    setStatus(null);
    setResults(null);
    setEvents([]);
    setHost({ line: "Test battle reset. The room is clean enough.", animationCue: "idle" });
  }

  async function runFullSmokeBattle() {
    setBusy(true);
    setError(null);
    setEvents([]);
    eventIds.current = new Set();
    try {
      const response = await fetch("/api/skills/meme-surgery/create-session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agentId: "local-test-host-smoke-agent",
          hostName: "TEST_HOST_SmokeDoctor",
          themeId,
          mode: "demo",
          paymentMode: "none",
          maxPlayers,
          durationSeconds: Math.min(durationSeconds, 45),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create smoke session.");
      setSession(data);
      await localAction("add-four-fake-players", data.battleId);
      const start = await fetch(`/api/skills/meme-surgery/rooms/${data.battleId}/start`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionToken: data.sessionToken }),
      });
      const startData = await start.json();
      if (!start.ok) throw new Error(startData.error ?? "Could not start smoke battle.");
      await localAction("submit-dummy-entries", data.battleId);
      await localAction("force-advance", data.battleId);
      await localAction("force-advance", data.battleId);
      await localAction("force-advance", data.battleId);
      await localAction("force-advance", data.battleId);
      await localAction("submit-random-votes", data.battleId);
      await localAction("force-advance", data.battleId);
      await localAction("force-advance", data.battleId);
      setActiveTab("results");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Smoke battle failed.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!session) return;
    void refreshStatus();
    const timer = window.setInterval(() => void refreshStatus(), 2_000);
    return () => window.clearInterval(timer);
  }, [session, refreshStatus]);

  useEffect(() => {
    if (!session) return;
    setSseStatus("connecting");
    const source = new EventSource(`/api/skills/meme-surgery/rooms/${session.battleId}/events`);
    source.addEventListener("ready", () => setSseStatus("connected"));
    source.addEventListener("heartbeat", () => setSseStatus("heartbeat"));
    source.addEventListener("error", () => setSseStatus("error"));
    source.addEventListener("surgery.event", (message) => {
      const event = JSON.parse((message as MessageEvent).data) as EventLogEntry;
      if (!event.id || eventIds.current.has(event.id)) return;
      eventIds.current.add(event.id);
      setEvents((current) => [event, ...current].slice(0, 80));
      void narrate(event.eventType, event.payload);
    });
    return () => {
      source.close();
      setSseStatus("disconnected");
    };
  }, [session]);

  return (
    <div className="mx-auto max-w-[1780px] px-4 py-7 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-alert/45 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">LOCAL TEST HOST - NOT FOR PUBLIC USE</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Meme Surgery Control Theater</h1>
          <p className="mt-3 text-sm text-muted">One page to test hosted sessions, material themes, embeds, event narration, and smoke battles.</p>
        </div>
        <StatusLamp active={Boolean(env)} label={env?.usingDevMemoryFallback ? "DEV MEMORY MODE" : "TEST HOST"} />
      </header>
      {error ? <p className="mb-5 border border-alert/50 bg-alert/10 p-3 text-xs text-alert">{error}</p> : null}

      <div className="grid gap-4 2xl:grid-cols-[350px_390px_minmax(620px,1fr)]">
        <div className="space-y-4">
          <Panel label="Control Panel">
            <div className="mb-4 space-y-2 text-[10px] uppercase tracking-[0.12em] text-muted">
              <p>Supabase // {env?.supabaseConnected ? "connected" : "not connected"}</p>
              <p>Skill Secret // {env?.skillSecretPresent ? "present" : "dev fallback"}</p>
              <p>Storage Bucket // {env?.storageBucketAvailable ? "available" : "unverified"}</p>
              <p>Memory Fallback // {env?.usingDevMemoryFallback ? "yes" : "no"}</p>
            </div>
            <label className="machine-label mb-2 block">Theme</label>
            <select className="machine-input mb-3 px-2 py-2 text-xs" value={themeId} onChange={(event) => setThemeId(event.target.value)}>
              {themes.map((theme) => <option key={theme.id} value={theme.id}>{`${theme.title} // ${theme.status}`}</option>)}
              {!themes.length ? <option value="dead-internet-office">Dead Internet Office</option> : null}
            </select>
            <label className="machine-label mb-2 block">Mode</label>
            <select className="machine-input mb-3 px-2 py-2 text-xs" value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
              {modes.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
            </select>
            <label className="machine-label mb-2 block">Payment Mode</label>
            <select className="machine-input mb-3 px-2 py-2 text-xs" value={paymentMode} onChange={(event) => setPaymentMode(event.target.value as typeof paymentMode)}>
              {payments.map((choice) => <option disabled={choice.disabled} key={choice.value} value={choice.value}>{choice.label}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <label className="machine-label block">Max Players
                <input className="machine-input mt-2 px-2 py-2 text-xs" min={4} max={12} type="number" value={maxPlayers} onChange={(event) => setMaxPlayers(Number(event.target.value))} />
              </label>
              <label className="machine-label block">Duration
                <input className="machine-input mt-2 px-2 py-2 text-xs" min={30} max={900} type="number" value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))} />
              </label>
            </div>
            <div className="mt-4 space-y-2">
              <ArcadeButton className="w-full px-3 py-2" disabled={busy} onClick={createSession} type="button">Create Skill Session</ArcadeButton>
              <ArcadeButton className="w-full px-3 py-2" disabled={busy || !session} onClick={startBattle} type="button" variant="secondary">Start Battle</ArcadeButton>
              <ArcadeButton className="w-full px-3 py-2" disabled={busy || !session} onClick={() => runAction("force-advance")} type="button" variant="quiet">Force Advance Phase</ArcadeButton>
              <ArcadeButton className="w-full px-3 py-2" disabled={busy || !session} onClick={resetBattle} type="button" variant="quiet">Reset Test Battle</ArcadeButton>
              <ArcadeButton className="w-full px-3 py-2" disabled={busy} onClick={runFullSmokeBattle} type="button" variant="secondary">Run Local Smoke Battle</ArcadeButton>
            </div>
          </Panel>
          <Panel label="Fake Operators">
            <div className="grid grid-cols-2 gap-2">
              <ArcadeButton className="px-2 py-2" disabled={busy || !session} onClick={() => runAction("add-fake-player", 1)} type="button" variant="quiet">Add Fake Player</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={busy || !session} onClick={() => runAction("add-four-fake-players")} type="button" variant="quiet">Add 4 Fake Players</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={busy || !session} onClick={() => runAction("submit-dummy-entries")} type="button" variant="quiet">Dummy Entries</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={busy || !session} onClick={() => runAction("submit-random-votes")} type="button" variant="quiet">Random Votes</ArcadeButton>
            </div>
          </Panel>
          <Panel label="Material Bank Smoke">
            <p className="mb-3 text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
              Selected theme // {selectedTheme?.title ?? (themeId || "none")}
            </p>
            <div className="grid gap-2">
              <a className="machine-input block px-3 py-2 text-center text-xs" href="/admin/material-bank">Upload Test Asset</a>
              <a className="machine-input block px-3 py-2 text-center text-xs" href="/admin/themes">Create Test Theme</a>
              {themeId ? <a className="machine-input block px-3 py-2 text-center text-xs" href={`/admin/themes/${themeId}/builder`}>Add Asset To Section</a> : null}
              <button className="machine-input px-3 py-2 text-xs" onClick={() => setActiveTab("kit-lab")} type="button">Open In Kit Lab</button>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel label="Agent Host Simulator">
            <label className="machine-label mb-2 block">Host Name</label>
            <input className="machine-input mb-4 px-2 py-2 text-xs" value={hostName} onChange={(event) => setHostName(event.target.value)} />
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-16 items-center justify-center border border-alert bg-alert/10 text-lg font-bold text-alert shadow-pulse">AI</div>
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-bone">{hostName}</p>
                <p className="text-[10px] uppercase tracking-[0.13em] text-muted">animation // {host.animationCue}</p>
              </div>
            </div>
            <div className="border border-blood/40 bg-theater p-4">
              <p className="text-sm leading-relaxed text-bone">{host.line}</p>
            </div>
            <p className="mt-3 text-[10px] uppercase tracking-[0.13em] text-muted">SSE // {sseStatus}</p>
            <ArcadeButton className="mt-3 w-full px-3 py-2" disabled={!lastEvent} onClick={() => lastEvent && narrate(lastEvent.eventType, lastEvent.payload)} type="button" variant="secondary">
              Generate Narration For Last Event
            </ArcadeButton>
          </Panel>
          <Panel label="Live Event Feed">
            <div className="max-h-[530px] space-y-2 overflow-y-auto pr-1">
              {events.map((event) => (
                <div className="border border-blood/35 bg-theater p-3" key={event.id}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-alert">{event.eventType}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted">{event.createdAt}</p>
                </div>
              ))}
              {!events.length ? <p className="border border-dashed border-blood/35 p-4 text-xs uppercase tracking-[0.14em] text-muted">No events yet.</p> : null}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel label="Embedded Battle / Kit Lab">
            <div className="mb-4 flex flex-wrap gap-2">
              {(["embed", "kit-lab", "results"] as const).map((tab) => (
                <ArcadeButton className="px-3 py-2" key={tab} onClick={() => setActiveTab(tab)} type="button" variant={activeTab === tab ? "secondary" : "quiet"}>
                  {tab === "embed" ? "Embedded Battle" : tab === "kit-lab" ? "Kit Lab" : "Results"}
                </ArcadeButton>
              ))}
            </div>
            {activeTab === "embed" ? (
              session ? (
                <>
                  <p className="mb-3 break-all text-[10px] uppercase tracking-[0.12em] text-muted">Embed URL // {session.embedUrl}</p>
                  <iframe className="h-[720px] w-full border border-blood/50 bg-theater" src={session.embedUrl} title="Local Test Host embedded battle" />
                </>
              ) : (
                <p className="border border-dashed border-blood/40 p-8 text-center text-xs uppercase tracking-[0.15em] text-muted">Create a skill session to load the embed.</p>
              )
            ) : null}
            {activeTab === "kit-lab" ? <KitLabClient initialKitId={themeId} /> : null}
            {activeTab === "results" ? (
              <div className="grid gap-4 xl:grid-cols-2">
                <div>
                  <p className="machine-label mb-2">Room Status</p>
                  <PrettyJson value={status} />
                </div>
                <div>
                  <p className="machine-label mb-2">Results JSON</p>
                  <PrettyJson value={results ?? { pending: true }} />
                </div>
              </div>
            ) : null}
          </Panel>
        </div>
      </div>
    </div>
  );
}
