"use client";

import { residentInfo } from "@/lib/game/resident";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { ArcadeLink } from "@/components/ui/arcade-button";
import { PopupDialog } from "@/components/ui/popup-dialog";
import { StateScreen } from "@/components/game/state-screen";
import { useEditorStore } from "@/components/game/editor/editor-store";
import type { CanvasEditorHandle } from "@/components/game/editor/canvas-editor-dynamic";
import { canSubmitEntry, remainingSeconds } from "@/lib/game/lifecycle";
import type { CanvasScene } from "@/lib/game/types";
import type { DeepFryLevel } from "@/lib/game/deep-fry";
import {
  joinBattle,
  loadBattleDraft,
  rematchBattle,
  saveBattleDraft,
  setBattleReady,
  startBattle,
  submitCanvas,
} from "@/lib/game/service";
import { setGuestDisplayName } from "@/lib/game/guest";
import { useBattle } from "@/lib/game/use-battle";
import { DynamicAssetDock } from "./dynamic-asset-dock";
import { InGameTopBar } from "./in-game-top-bar";
import { PublicBattleHeader } from "./public-battle-header";
import { PublicResultsView } from "./public-results-view";
import { PublicTallyView } from "./public-tally-view";
import { PublicVotingGrid } from "./public-voting-grid";
import { SubmitPanel } from "./submit-panel";
import { SurgeryCanvas } from "./surgery-canvas";
import { RoomFeed } from "./room-feed";
import { DevnetWalletPanel } from "./devnet-wallet-panel";

export function PublicBattleShell({ battleId }: { battleId: string }) {
  const editorRef = useRef<CanvasEditorHandle>(null);
  const { applyBundle, bundle, user, loading, error, phase, now, refresh } = useBattle(battleId);
  const nodes = useEditorStore((state) => state.nodes);
  const canvasBackground = useEditorStore((state) => state.background);
  const placedAssetIds = useEditorStore((state) => state.placedAssetIds);
  const reset = useEditorStore((state) => state.reset);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [copied, setCopied] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [brushColor, setBrushColor] = useState("#111111");
  const [brushSize, setBrushSize] = useState(12);
  const [drawMode, setDrawMode] = useState(false);
  const [deepFryLevel, setDeepFryLevel] = useState<DeepFryLevel>(0);
  const [strokeCount, setStrokeCount] = useState(0);
  const [joinName, setJoinName] = useState("");
  const [submissionPending, setSubmissionPending] = useState(false);
  const hydrate = useEditorStore((state) => state.hydrate);
  const [restored, setRestored] = useState<{ key: string; scene: CanvasScene | null } | null>(null);
  const [draftNotice, setDraftNotice] = useState("Not saved yet");
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const draftSession = useRef<{ scene: CanvasScene | null; saved: CanvasScene | null; saving: boolean }>({ scene: null, saved: null, saving: false });
  const autoSubmitAttempted = useRef(false);

  const roomId = bundle?.battle.id;
  const roundKey = bundle?.battle.roundId ?? roomId;
  const seatId = user?.id;
  const composing = phase === "creating" || phase === "mutation_revealed";
  const seated = Boolean(seatId && bundle?.players.some((player) => player.userId === seatId));
  const locked = Boolean(seatId && bundle?.submissions.some((entry) => entry.userId === seatId));
  const restoreKey = roomId && roundKey && seatId ? `${roomId}:${roundKey}:${seatId}` : "";
  const readyToEdit = Boolean(restoreKey && restored?.key === restoreKey);

  useEffect(() => {
    reset();
    autoSubmitAttempted.current = false;
    setDeepFryLevel(0);
    setStrokeCount(0);
    setSubmissionPending(false);
    setConfirmSubmit(false);
    setDraftNotice("Not saved yet");
  }, [battleId, roundKey, reset]);

  useEffect(() => {
    if (!roomId || !restoreKey || !composing || !seated || locked || readyToEdit) return;
    let active = true;
    setDraftNotice("Checking for a saved draft…");
    void loadBattleDraft(roomId).then((draft) => {
      if (!active) return;
      if (draft?.scene) {
        hydrate(draft.scene);
        setDeepFryLevel(draft.scene.deepFryLevel ?? 0);
      }
      draftSession.current = { scene: null, saved: null, saving: false };
      setRestored({ key: restoreKey, scene: draft?.scene ?? null });
      setDraftNotice(draft ? "Draft restored" : "Not saved yet");
    }).catch(() => {
      if (!active) return;
      setDraftNotice("Draft recovery unavailable");
    });
    return () => { active = false; };
  }, [roomId, restoreKey, composing, seated, locked, readyToEdit, restoreAttempt, hydrate]);

  useEffect(() => {
    if (bundle?.submissions.some((submission) => submission.userId === user?.id)) setSubmissionPending(false);
  }, [bundle?.submissions, user?.id]);

  const onSceneChange = useCallback((scene: CanvasScene) => {
    const draft = draftSession.current;
    if (draft.scene === scene) return;
    if (!draft.scene) {
      // The mounted canvas is the recovered draft, or the untouched blank canvas.
      draft.saved = scene;
    } else {
      setDraftNotice("Unsaved changes");
    }
    draft.scene = scene;
  }, []);

  useEffect(() => {
    if (!roomId || !readyToEdit || !composing || !seated || locked || submissionPending) return;
    const draft = draftSession.current;
    let cancelled = false;
    async function saveLatestDraft() {
      const table = editorRef.current;
      const scene = draft.scene;
      if (cancelled || draft.saving || !table || !scene || scene === draft.saved) return;
      draft.saving = true;
      setDraftNotice("Saving draft…");
      try {
        const image = await table.exportSubmissionImage(scene);
        if (cancelled || draft.scene !== scene) return;
        if (!image) throw new Error("Canvas export is not ready.");
        await saveBattleDraft(roomId!, scene, image, roundKey);
        draft.saved = scene;
        if (draftSession.current === draft && draft.scene === scene) setDraftNotice("Draft saved");
      } catch {
        if (!cancelled && draft.scene === scene) setDraftNotice("Save failed · retrying");
      } finally {
        draft.saving = false;
      }
    }
    const timer = window.setInterval(() => void saveLatestDraft(), 1500);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [roomId, roundKey, restoreKey, readyToEdit, composing, seated, locked, submissionPending]);

  useEffect(() => {
    if (!bundle || !user || !readyToEdit || !seated || busy || submissionPending || autoSubmitAttempted.current) return;
    if (!["creating", "mutation_revealed"].includes(bundle.battle.status) || !bundle.battle.endsAt) return;
    if (bundle.submissions.some((submission) => submission.userId === user.id)) return;
    if (!nodes.length && !strokeCount && canvasBackground === "#ffffff") return;
    const millisecondsLeft = new Date(bundle.battle.endsAt).getTime() - now;
    if (millisecondsLeft > 2500 || millisecondsLeft < -1000) return;
    autoSubmitAttempted.current = true;
    setSubmissionPending(true);
    void (async () => {
      const scene = editorRef.current?.serializeScene();
      if (!scene) {
        setSubmissionPending(false);
        return;
      }
      try {
        const image = await editorRef.current?.exportSubmissionImage(scene);
        if (!image) throw new Error("Canvas export is not ready.");
        // An older draft upload may still be in flight. Prioritize this final submission
        // over starting a second, competing draft write at the deadline.
        if (!draftSession.current.saving) {
          await saveBattleDraft(bundle.battle.id, scene, image, bundle.battle.roundId ?? bundle.battle.id).catch(() => undefined);
        }
        const next = await submitCanvas(bundle.battle, user, scene, image, placedAssetIds);
        if (next) applyBundle(next);
        else { await refresh(); setSubmissionPending(false); }
      } catch {
        // At zero, the server promotes the most recent saved draft.
        setSubmissionPending(false);
        await refresh();
      }
    })();
  }, [applyBundle, bundle, busy, canvasBackground, nodes.length, now, placedAssetIds, readyToEdit, refresh, seated, strokeCount, submissionPending, user]);

  if (loading) return <StateScreen loading message="Loading battle..." />;
  if (!bundle) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <section className="site-shell relative rounded-[28px] border border-[#cb9973]/35 bg-[#27251f] p-7 shadow-[0_24px_70px_rgba(0,0,0,.35)]">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-alert">Battle Not Found</p>
          <h1 className="text-4xl font-black uppercase tracking-[-0.03em] text-bone">The operating room is missing.</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            This battle does not exist, was never created in this storage mode, or the link points at the wrong room.
          </p>
          {process.env.NODE_ENV !== "production" ? (
            <pre className="mt-4 overflow-auto rounded-2xl border border-blood/35 bg-black/30 p-3 text-[10px] text-muted">
              {JSON.stringify({ requestedBattleId: battleId, error: error ?? null }, null, 2)}
            </pre>
          ) : null}
          <ArcadeLink className="mt-5 inline-flex" href="/play" variant="secondary">
            Back to Play
          </ArcadeLink>
        </section>
      </main>
    );
  }

  const activeBundle = bundle;
  const effectiveJoinName = joinName || user?.displayName.replace(/_/g, " ") || "";
  const isHost = user?.id === bundle.battle.hostUserId;
  const isJoined = Boolean(user && bundle.players.some((player) => player.userId === user.id));
  const minimumPlayers = bundle.battle.minimumPlayers ?? 2;
  const readyPlayers = bundle.players.filter((player) => player.ready).length;
  const fundedPlayers = new Set((bundle.stakes ?? []).filter((stake) => stake.status === "confirmed").map((stake) => stake.userId));
  const allStakesFunded = !bundle.battle.isWager || bundle.players.every((player) => fundedPlayers.has(player.userId));
  const enoughPlayers = readyPlayers >= minimumPlayers && readyPlayers === bundle.players.length && allStakesFunded;
  const countdown = phase === "countdown";
  const creating = phase === "creating" || phase === "mutation_revealed";
  const voting = phase === "submitting_locked" || phase === "voting";
  const remaining = creating ? remainingSeconds(bundle.battle.endsAt, new Date(now)) : undefined;
  const hasSubmitted = bundle.submissions.some((submission) => submission.userId === user?.id);
  const submitted = hasSubmitted || submissionPending;
  const currentPlayer = bundle.players.find((player) => player.userId === user?.id);
  const submissionOpen = canSubmitEntry(bundle.battle, new Date(now));
  const submitDisabled = busy || submissionPending || !readyToEdit || !seated || !submissionOpen || (!nodes.length && !strokeCount && canvasBackground === "#ffffff");
  const submitLabel = busy ? "Submitting..." : remaining !== undefined && remaining <= 0 ? "Expired" : "Submit";

  async function start() {
    if (!user) return;
    setBusy(true);
    setActionError(null);
    try {
      await startBattle(activeBundle.battle, user);
      await refresh();
      setBusy(false);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not start battle.");
      setBusy(false);
    }
  }

  async function submit() {
    if (!user || busy || submissionPending || !seated || !readyToEdit) return;
    if (!nodes.length && !strokeCount && canvasBackground === "#ffffff") {
      setActionError("Add an image, caption, brush stroke, fill, or background first.");
      return;
    }
    setBusy(true);
    setSubmissionPending(true);
    setConfirmSubmit(false);
    setActionError(null);
    try {
      const scene = editorRef.current?.serializeScene();
      if (!scene) throw new Error("Canvas scene is not ready.");
      const image = await editorRef.current?.exportSubmissionImage(scene);
      if (!image) throw new Error("Canvas export is not ready.");
      const next = await submitCanvas(activeBundle.battle, user, scene, image, placedAssetIds);
      if (next) applyBundle(next);
      else { await refresh(); setSubmissionPending(false); }
      setBusy(false);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not submit meme.");
      setSubmissionPending(false);
      setBusy(false);
    }
  }

  async function join() {
    if (!user) return;
    setBusy(true);
    setActionError(null);
    try {
      const displayName = setGuestDisplayName(effectiveJoinName);
      await joinBattle(activeBundle.battle.roomCode, { ...user, displayName });
      await refresh();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not join room.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/battle/${activeBundle.battle.roomCode}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch { setActionError("Clipboard unavailable. Copy the room URL from your address bar."); }
  }

  async function toggleReady() {
    if (!currentPlayer) return;
    setBusy(true);
    setActionError(null);
    try {
      await setBattleReady(activeBundle.battle.id, !currentPlayer.ready);
      await refresh();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update ready status.");
    } finally {
      setBusy(false);
    }
  }

  async function rematch() {
    setBusy(true);
    setActionError(null);
    try {
      await rematchBattle(activeBundle.battle.id);
      await refresh();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not start the next round.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`public-game-shell ${creating && focusMode ? "mx-auto max-w-none px-4 py-0 sm:px-6" : "mx-auto max-w-[1600px] px-4 py-6 sm:px-6"}`}>
      {creating && currentPlayer?.resident && <aside className="flex items-center gap-2 text-sm"><img src={residentInfo(currentPlayer.resident)?.image} width={40} height={40} alt="" />{residentInfo(currentPlayer.resident)?.label} · {currentPlayer.displayName}</aside>}
      {!creating ? <PublicBattleHeader battle={bundle.battle} phase={phase} remaining={remaining} /> : null}
      {error ? <p role="status" className="mb-3 rounded-lg border border-alert/40 p-3 text-sm text-bone">Connection interrupted. Showing the last available room state. <button className="underline" onClick={() => void refresh()} type="button">Retry</button></p> : null}
      {actionError ? <p className="mb-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{actionError}</p> : null}

      {phase === "waiting" ? (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="site-shell relative rounded-[26px] border border-white/10 bg-[#27251f] p-5 sm:p-6">
            <p className="mb-3 text-[10px] font-black uppercase tracking-[0.18em] text-[#eab183]">{isJoined ? "Private room is live" : "You were invited"}</p>
            <h2 className="mb-6 text-3xl font-black uppercase leading-[.95] tracking-[-.04em] text-bone">{isJoined ? <>Share the link.<br /><span className="text-[#cb9973]">Start together.</span></> : <>Choose a name.<br /><span className="text-[#cb9973]">Join in one tap.</span></>}</h2>
            {!isJoined ? (
              <div className="mb-6 rounded-[20px] border border-[#cb9973]/35 bg-[#cb9973]/10 p-4">
                <label className="text-[10px] font-black uppercase tracking-[.14em] text-white/45">Player name
                  <input className="machine-input mt-2 text-base" maxLength={30} onChange={(event) => setJoinName(event.target.value)} value={effectiveJoinName} />
                </label>
                <ArcadeButton className="mt-3 w-full" disabled={busy || !effectiveJoinName.trim()} onClick={join} type="button">{busy ? "Joining..." : "Join room"}</ArcadeButton>
              </div>
            ) : null}
            <div className="mb-5 rounded-[20px] border border-white/10 bg-white/[.035] p-4">
              <p className="mb-4 text-sm text-muted">{bundle.battle.isWager ? `${fundedPlayers.size}/${bundle.players.length} seats funded. All four players must fund and mark ready before launch.` : `Anyone with this URL can join. This test starts with ${minimumPlayers} players; the ballot adapts from one to three medals.`}</p>
              {currentPlayer?.ready ? (
                <p role="status" className="mb-3 text-sm font-bold text-bone">
                  {enoughPlayers
                    ? isHost ? "Everyone is ready. Start the battle when you’re ready." : "Everyone is ready. Waiting for the host to start."
                    : "You’re ready. Waiting for the other seats."}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                {isHost ? <ArcadeButton disabled={!enoughPlayers || busy} onClick={start} type="button">{busy ? "Starting..." : enoughPlayers ? "Start Battle" : bundle.battle.isWager && !allStakesFunded ? `Funded ${fundedPlayers.size}/${bundle.players.length}` : `Ready ${readyPlayers}/${Math.max(minimumPlayers, bundle.players.length)}`}</ArcadeButton> : null}
                <ArcadeButton onClick={copyInvite} type="button" variant="secondary">{copied ? "Copied" : "Copy Invite"}</ArcadeButton>
                {isJoined ? <ArcadeButton disabled={busy} onClick={toggleReady} type="button" variant={currentPlayer?.ready ? "quiet" : "secondary"}>{currentPlayer?.ready ? "Not ready" : "I'm ready"}</ArcadeButton> : null}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {bundle.players.map((player) => (
                <div className="rounded-[16px] border border-white/10 bg-white/[.035] p-4" key={player.id}>
                  {player.resident && <figure className="mb-2 flex items-center gap-2"><img width={56} height={56} src={residentInfo(player.resident)?.image} alt="" /><figcaption>{residentInfo(player.resident)?.label}</figcaption></figure>}
                  <p className="font-bold uppercase tracking-[0.12em] text-bone">{player.displayName}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">{player.userId === bundle.battle.hostUserId ? "Host · " : ""}{bundle.battle.isWager ? `${fundedPlayers.has(player.userId) ? "Funded" : "Unfunded"} · ` : ""}{player.ready ? "Ready" : "Not ready"}</p>
                </div>
              ))}
              {Array.from({ length: Math.max(0, bundle.battle.maxPlayers - bundle.players.length) }, (_, index) => (
                <div className="rounded-[16px] border border-dashed border-white/15 p-4 text-muted" key={index}>
                  Empty slot
                </div>
              ))}
            </div>
          </div>
          <aside className="space-y-4">
            {bundle.battle.isWager ? <DevnetWalletPanel bundle={bundle} onChanged={refresh} userId={isJoined ? user?.id : undefined} /> : null}
            <RoomFeed bundle={bundle} onChanged={refresh} phase={phase} userId={user?.id} />
            <div className="site-shell relative rounded-[24px] border border-white/10 bg-[#27251f] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-muted">Theme</p>
              <h2 className="mt-2 text-2xl font-black uppercase text-bone">{bundle.kit.name}</h2>
              <p className="mt-2 text-sm text-muted">{bundle.kit.description}</p>
            </div>
          </aside>
        </section>
      ) : null}

      {countdown ? (
        <section className="site-shell relative mx-auto max-w-2xl overflow-hidden rounded-[30px] border border-[#cb9973]/40 bg-[#302c26] p-8 text-center sm:p-12">
          <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#eab183]">Round {bundle.battle.roundNumber ?? 1} · Prompt revealed</p>
          <h2 className="mt-4 text-4xl font-black uppercase leading-none tracking-[-.05em] text-bone">{bundle.battle.prompt}</h2>
          <p className="mt-6 font-mono text-7xl font-black text-[#cb9973]">{remainingSeconds(bundle.battle.startsAt, new Date(now))}</p>
          <p className="mt-3 text-xs font-black uppercase tracking-[.16em] text-white/40">Surgery begins together</p>
        </section>
      ) : null}

      {creating ? (
        <section className={focusMode ? "min-w-0 max-w-full overflow-x-clip pb-28" : "min-w-0 max-w-full overflow-x-clip pb-32"}>
          <InGameTopBar
            battle={bundle.battle}
            focusMode={focusMode}
            onFocusToggle={() => setFocusMode((current) => !current)}
            onSubmit={() => setConfirmSubmit(true)}
            playerCount={bundle.players.length}
            remaining={remaining ?? 0}
            submissionCount={bundle.submissions.length}
            submitting={submissionPending}
            submitted={submitted}
            submitDisabled={submitDisabled}
            submitLabel={submitLabel}
          />
          {hasSubmitted ? (
            <div className="mx-auto mt-6 grid max-w-5xl gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
              <section className="site-shell relative rounded-[28px] border border-[#eab183]/30 bg-[#27251f] p-7 text-center">
                <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#eab183]">{hasSubmitted ? "Meme locked" : "Compressing and uploading"}</p>
                <h2 className="mt-3 text-4xl font-black uppercase tracking-[-.04em] text-bone">{hasSubmitted ? "Sent to surgery." : "Locking your meme…"}</h2>
                <p className="mt-3 text-sm text-muted">{hasSubmitted ? `${bundle.submissions.length}/${bundle.players.length} submissions received. Voting opens for everyone together.` : "Your canvas is safely frozen on this device while the smaller submission file is stored."}</p>
              </section>
              <RoomFeed bundle={bundle} onChanged={refresh} phase={phase} userId={user?.id} />
            </div>
          ) : !seated ? <p className="p-6 text-bone">This round is in progress. You can watch the results when voting opens.</p> : !readyToEdit ? <div className="p-6 text-bone" role="status">{draftNotice} {draftNotice === "Draft recovery unavailable" ? <span className="flex flex-wrap gap-3"><button type="button" className="min-h-11 underline" onClick={() => setRestoreAttempt((value) => value + 1)}>Retry recovery</button><button type="button" className="min-h-11 underline" onClick={() => { if (window.confirm("Continue with a blank canvas? Saving may replace an existing draft.")) { reset(); setDeepFryLevel(0); draftSession.current = { scene: null, saved: null, saving: false }; setRestored({key: restoreKey, scene: null}); setDraftNotice("Started without restoring"); } }}>Start blank</button></span> : null}</div> : <><p role="status" className="mb-2 text-sm text-muted">{submissionPending ? "Submitting… Keep this window open." : draftNotice}</p><div inert={submissionPending} className={`game-creation-grid grid min-w-0 max-w-full gap-3 ${
            focusMode ? "xl:grid-cols-[minmax(0,1fr)_minmax(220px,300px)]" : "xl:grid-cols-[minmax(0,1fr)_minmax(250px,340px)] 2xl:grid-cols-[200px_minmax(0,1fr)_320px]"
          }`}>
            {!focusMode ? (
              <div className="game-room-column order-3 min-w-0 space-y-3 xl:col-span-2 2xl:col-span-1 2xl:order-1">
                <RoomFeed bundle={bundle} onChanged={refresh} phase={phase} userId={user?.id} />
                <div className="rounded-[20px] border border-white/10 bg-[#27251f] p-4 text-xs text-muted">
                  Tap an asset to place it. Select anything on the canvas for quick tools.
                </div>
              </div>
            ) : null}
            <div className="order-1 min-w-0 2xl:order-2"><SurgeryCanvas key={restoreKey} brushColor={brushColor} brushSize={brushSize} deepFryLevel={deepFryLevel} drawMode={drawMode} focusMode={focusMode} initialScene={restored?.scene ?? null} kit={bundle.kit} onSceneChange={onSceneChange} onStrokeCountChange={setStrokeCount} ref={editorRef} sceneKey={bundle.battle.roundId ?? bundle.battle.id} /></div>
            <div className="game-kit-column order-2 min-w-0 2xl:order-3"><DynamicAssetDock brushTools={{ color: brushColor, drawMode, onColor: setBrushColor, onDrawMode: setDrawMode, onSize: setBrushSize, onUndo: () => editorRef.current?.undoStroke(), size: brushSize }} compact={focusMode} deepFryLevel={deepFryLevel} kit={bundle.kit} onDeepFryLevel={setDeepFryLevel} /></div>
          </div>
          <SubmitPanel
            disabled={submitDisabled || submissionPending}
            expired={(remaining ?? 0) <= 0}
            onRequestSubmit={() => setConfirmSubmit(true)}
            submitted={submitted}
          />
          {confirmSubmit && !submissionPending ? (
            <PopupDialog label="Submit this surgery?" className="open:flex items-center justify-center bg-theater/85 p-5" onDismiss={() => setConfirmSubmit(false)}>
              <section className="site-shell relative max-w-sm rounded-[26px] border border-[#cb9973]/45 bg-[#27251f] p-6 shadow-[0_24px_80px_rgba(0,0,0,.5)]">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-alert">Submit this surgery?</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  This locks your meme for voting. The patient goes straight into public judgment.
                </p>
                <div className="mt-5 flex gap-3">
                  <ArcadeButton disabled={submitDisabled} onClick={submit} type="button">
                    {busy ? "Submitting..." : "Submit"}
                  </ArcadeButton>
                  <ArcadeButton data-popup-focus onClick={() => setConfirmSubmit(false)} type="button" variant="quiet">
                    Keep Editing
                  </ArcadeButton>
                </div>
              </section>
            </PopupDialog>
          ) : null}</>}
        </section>
      ) : null}

      {voting ? (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0"><PublicVotingGrid bundle={bundle} now={now} onBundle={applyBundle} onChanged={refresh} phase={phase} user={user} /></div>
          <RoomFeed bundle={bundle} onChanged={refresh} phase={phase} userId={user?.id} />
        </section>
      ) : null}
      {phase === "reveal" ? (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0"><PublicTallyView bundle={bundle} /></div>
          <RoomFeed bundle={bundle} onChanged={refresh} phase={phase} userId={user?.id} />
        </section>
      ) : null}
      {phase === "finished" ? (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0"><PublicResultsView bundle={bundle} busy={busy} isHost={isHost} onChanged={refresh} onRematch={rematch} /></div>
          <RoomFeed bundle={bundle} onChanged={refresh} phase={phase} userId={user?.id} />
        </section>
      ) : null}
    </main>
  );
}
