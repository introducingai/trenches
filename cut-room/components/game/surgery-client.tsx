"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { AgentHostPanel } from "./agent-host-panel";
import { BattleHeader } from "./battle-header";
import { StateScreen } from "./state-screen";
import { CanvasEditor, type CanvasEditorHandle } from "./editor/canvas-editor-dynamic";
import { LayerControls } from "./editor/layer-controls";
import { OrganBank } from "./editor/organ-bank";
import { useEditorStore } from "./editor/editor-store";
import { canSubmitEntry, remainingSeconds } from "@/lib/game/lifecycle";
import { submitCanvas } from "@/lib/game/service";
import { useBattle } from "@/lib/game/use-battle";

function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function SurgeryClient({ code }: { code: string }) {
  const router = useRouter();
  const editorRef = useRef<CanvasEditorHandle>(null);
  const { bundle, user, loading, error, phase, now } = useBattle(code);
  const nodes = useEditorStore((state) => state.nodes);
  const placedAssetIds = useEditorStore((state) => state.placedAssetIds);
  const reset = useEditorStore((state) => state.reset);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showMutationStrike, setShowMutationStrike] = useState(false);
  const mutationShown = useRef(false);

  useEffect(() => {
    reset();
  }, [code, reset]);

  const remaining = bundle
    ? remainingSeconds(bundle.battle.endsAt, new Date(now))
    : 0;
  const elapsed = bundle ? bundle.battle.durationSeconds - remaining : 0;
  const mutationVisible = phase === "mutation_revealed";

  useEffect(() => {
    if (phase === "waiting") router.replace(`/battle/${code}/lobby`);
    if (phase === "submitting_locked" || phase === "voting") router.replace(`/battle/${code}/vote`);
    if (phase === "reveal" || phase === "finished") router.replace(`/battle/${code}/results`);
  }, [phase, code, router]);

  useEffect(() => {
    if (!mutationVisible || mutationShown.current) return;
    mutationShown.current = true;
    setShowMutationStrike(true);
    const timeout = window.setTimeout(() => setShowMutationStrike(false), 2200);
    return () => window.clearTimeout(timeout);
  }, [mutationVisible]);

  if (loading) return <StateScreen loading message="Scrubbing into procedure..." />;
  if (error || !bundle) return <StateScreen message={error ?? "Battle unavailable."} />;

  const activeBattle = bundle.battle;
  const submitted = bundle.submissions.some((submission) => submission.userId === user?.id);
  const submissionOpen = canSubmitEntry(activeBattle, new Date(now));
  const countdownRemaining = remainingSeconds(activeBattle.startsAt, new Date(now));
  const warningAt = Math.min(60, Math.ceil(bundle.battle.durationSeconds * 0.4));
  const dangerAt = Math.min(30, Math.ceil(bundle.battle.durationSeconds * 0.2));
  const criticalAt = Math.min(15, Math.ceil(bundle.battle.durationSeconds * 0.1));
  const urgency =
    remaining <= criticalAt
      ? "critical"
      : remaining <= dangerAt
        ? "danger"
        : remaining <= warningAt
          ? "warning"
          : "stable";
  const progress = Math.min(100, (elapsed / bundle.battle.durationSeconds) * 100);

  async function submit() {
    if (!user) return;
    if (nodes.length === 0) {
      setActionError("Place at least one asset or caption before submission.");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      const scene = editorRef.current?.serializeScene();
      if (!scene) throw new Error("Canvas scene is not ready.");
      const png = await editorRef.current?.exportPng(scene);
      if (!png) throw new Error("Canvas export is not ready.");
      await submitCanvas(activeBattle, user, scene, png, placedAssetIds);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Submission failed.");
      setBusy(false);
    }
  }

  if (phase === "countdown") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <BattleHeader battle={activeBattle} phase={phase} />
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <Panel className="py-16 text-center" label="Sterilizing Theater">
            <p className="machine-label mb-5 text-alert">Procedure Armed</p>
            <p className="text-6xl font-bold tracking-[0.2em] text-bone">{clock(countdownRemaining)}</p>
            <p className="mt-6 text-xs uppercase tracking-[0.18em] text-muted">
              Shared canvas opens when the countdown expires.
            </p>
          </Panel>
          <AgentHostPanel bundle={bundle} compact phase={phase} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6">
      {showMutationStrike ? (
        <div className="mutation-strike pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-theater/80 px-5">
          <div className="border-y-2 border-alert bg-alert/10 px-8 py-8 text-center shadow-pulse">
            <p className="machine-label mb-4 text-alert">Protocol Interrupt</p>
            <p className="text-2xl font-bold uppercase tracking-[0.2em] text-alert sm:text-4xl">Mutation Incoming</p>
            <p className="mt-5 text-sm uppercase tracking-[0.12em] text-bone">{bundle.battle.mutationRule}</p>
          </div>
        </div>
      ) : null}
      <BattleHeader battle={bundle.battle} phase={phase ?? undefined} />
      <div className="mb-5 grid gap-4 md:grid-cols-[1fr_auto]">
        <Panel label="Prompt" className="py-3">
          <p className="text-sm text-bone">{bundle.battle.prompt}</p>
          {mutationVisible ? (
            <p className="mt-3 border border-alert bg-alert/10 p-3 text-xs font-bold uppercase tracking-[0.12em] text-alert">
              {bundle.battle.mutationRule}
            </p>
          ) : (
            <p className="mt-3 text-xs text-muted">
              Mutation sealed until halfway: {clock(remainingSeconds(bundle.battle.mutationRevealsAt, new Date(now)))}
            </p>
          )}
        </Panel>
        <Panel
          label={`Surgical Clock // ${urgency}`}
          className={`flex min-w-56 flex-col justify-center ${urgency === "warning" ? "timer-warning" : ""} ${
            urgency === "danger" || urgency === "critical" ? "timer-critical" : ""
          }`}
        >
          <p className={`text-4xl font-bold tracking-[0.16em] ${urgency === "danger" || urgency === "critical" ? "text-alert" : "text-bone"}`}>
            {clock(remaining)}
          </p>
          <div className="mt-4 h-1.5 overflow-hidden bg-blood/20">
            <div
              className={`h-full transition-all ${urgency === "danger" || urgency === "critical" ? "bg-alert" : urgency === "warning" ? "bg-gold" : "bg-monitor"}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(540px,1fr)_340px]">
        <div className="space-y-4">
          <CanvasEditor kit={bundle.kit} ref={editorRef} />
          <LayerControls />
          <Panel label="Submission Lock">
          {actionError ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-xs text-alert">{actionError}</p> : null}
          {submitted ? (
            <div className="border border-monitor/50 bg-monitor/10 p-3 text-xs uppercase tracking-[0.15em] text-monitor">
              Submission sealed. Awaiting operators.
            </div>
          ) : (
            <>
              {!submissionOpen ? (
                <div className="mb-4 border border-alert bg-alert/10 p-3 text-xs font-bold uppercase tracking-[0.14em] text-alert">
                  Disqualified // No submission received
                </div>
              ) : null}
              <ArcadeButton className="w-full" disabled={busy || !submissionOpen} onClick={submit} type="button">
                {busy ? "Uploading..." : "Submit PNG"}
              </ArcadeButton>
            </>
          )}
          </Panel>
        </div>
        <div className="space-y-4">
          <AgentHostPanel bundle={bundle} compact phase={phase} />
          <OrganBank kit={bundle.kit} />
        </div>
      </div>
    </div>
  );
}
