"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { LOCAL_DEMO_KITS } from "@/lib/game/demo";
import { ensureGuestUser } from "@/lib/game/guest";
import { backendLabel, createSoloBattle, getAvailableKits, type SoloBattleInput } from "@/lib/game/service";
import type { Kit } from "@/lib/game/types";

export function SoloBattleClient({ initialThemeId }: { initialThemeId?: string }) {
  const router = useRouter();
  const [kits, setKits] = useState<Kit[]>(LOCAL_DEMO_KITS);
  const [kitId, setKitId] = useState(LOCAL_DEMO_KITS[0].id);
  const [prompt, setPrompt] = useState(LOCAL_DEMO_KITS[0].prompts[0] ?? "Make the internet look medically unwell.");
  const [durationSeconds, setDurationSeconds] = useState<number | null>(60);
  const [fakeOpponents, setFakeOpponents] = useState(3);
  const [packMode, setPackMode] = useState<SoloBattleInput["packMode"]>("random_seeded");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kit = useMemo(() => kits.find((candidate) => candidate.id === kitId) ?? kits[0] ?? LOCAL_DEMO_KITS[0], [kitId, kits]);

  useEffect(() => {
    getAvailableKits()
      .then((available) => {
        if (!available.length) return;
        setKits(available);
        const selectedKit = initialThemeId
          ? available.find((candidate) => candidate.id === initialThemeId || candidate.themeId === initialThemeId) ?? available[0]
          : available[0];
        setKitId(selectedKit.id);
        setPrompt(selectedKit.prompts[0] ?? prompt);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load themes."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialThemeId]);

  function randomPrompt() {
    const prompts = kit.prompts.length ? kit.prompts : LOCAL_DEMO_KITS[0].prompts;
    setPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  }

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const user = await ensureGuestUser();
      const battle = await createSoloBattle({
        kitId,
        prompt,
        durationSeconds,
        fakeOpponents,
        packMode,
      }, user);
      router.push(`/battle/${battle.id}?solo=1`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start solo surgery.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Dev Simulator</p>
          <h1 className="text-4xl font-black uppercase tracking-[-0.03em] text-bone">Solo Battle Simulator</h1>
          <p className="mt-3 text-sm text-muted">Launch directly into the real battle screen with fake opponents and dev controls.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel label="Solo Setup">
          <label className="machine-label mb-2 block" htmlFor="solo-theme">Theme</label>
          <select
            className="machine-input mb-4 px-3 py-3 text-sm"
            id="solo-theme"
            onChange={(event) => {
              const next = kits.find((candidate) => candidate.id === event.target.value);
              setKitId(event.target.value);
              if (next?.prompts[0]) setPrompt(next.prompts[0]);
            }}
            value={kitId}
          >
            {kits.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
          </select>
          <label className="machine-label mb-2 block" htmlFor="solo-prompt">Prompt</label>
          <textarea className="machine-input mb-3 min-h-28 px-3 py-3 text-sm" id="solo-prompt" onChange={(event) => setPrompt(event.target.value)} value={prompt} />
          <ArcadeButton className="px-3 py-2" onClick={randomPrompt} type="button" variant="quiet">Random Prompt</ArcadeButton>
        </Panel>
        <Panel label="Simulation Controls">
          <label className="machine-label mb-2 block" htmlFor="solo-duration">Duration</label>
          <select className="machine-input mb-4 px-3 py-3 text-sm" id="solo-duration" onChange={(event) => setDurationSeconds(event.target.value === "none" ? null : Number(event.target.value))} value={durationSeconds ?? "none"}>
            <option value={30}>30 seconds</option>
            <option value={60}>1 minute</option>
            <option value={180}>3 minutes</option>
            <option value="none">No timer</option>
          </select>
          <label className="machine-label mb-2 block" htmlFor="solo-fakes">Fake opponents</label>
          <select className="machine-input mb-4 px-3 py-3 text-sm" id="solo-fakes" onChange={(event) => setFakeOpponents(Number(event.target.value))} value={fakeOpponents}>
            {[0, 1, 3, 5].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
          <label className="machine-label mb-2 block" htmlFor="solo-pack">Pack mode</label>
          <select className="machine-input mb-4 px-3 py-3 text-sm" id="solo-pack" onChange={(event) => setPackMode(event.target.value as SoloBattleInput["packMode"])} value={packMode}>
            <option value="all">Use all assets</option>
            <option value="random_seeded">Random pack</option>
            <option value="suggested">Suggested pack</option>
          </select>
          {error ? <p className="mb-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
          <ArcadeButton className="w-full" disabled={busy || !prompt.trim()} onClick={start} type="button">
            {busy ? "Starting..." : "Start Solo Surgery"}
          </ArcadeButton>
        </Panel>
      </div>
    </main>
  );
}
