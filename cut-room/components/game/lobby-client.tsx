"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { BattleHeader } from "./battle-header";
import { AgentHostPanel } from "./agent-host-panel";
import { KitPreview } from "./kit-preview";
import { StateScreen } from "./state-screen";
import { useBattle } from "@/lib/game/use-battle";
import { leaveBattle, startBattle } from "@/lib/game/service";

export function LobbyClient({ code }: { code: string }) {
  const router = useRouter();
  const { bundle, user, loading, error, phase } = useBattle(code);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!phase) return;
    if (phase === "countdown" || phase === "creating" || phase === "mutation_revealed") {
      router.replace(`/battle/${code}/surgery`);
    }
    if (phase === "submitting_locked" || phase === "voting") router.replace(`/battle/${code}/vote`);
    if (phase === "reveal" || phase === "finished") router.replace(`/battle/${code}/results`);
  }, [phase, code, router]);

  async function begin() {
    if (!bundle || !user) return;
    setBusy(true);
    setActionError(null);
    try {
      await startBattle(bundle.battle, user);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not start battle.");
      setBusy(false);
    }
  }

  async function leave() {
    if (!bundle || !user) return;
    setBusy(true);
    setActionError(null);
    try {
      await leaveBattle(bundle.battle, user);
      router.replace("/");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not leave battle.");
      setBusy(false);
    }
  }

  if (loading) return <StateScreen loading message="Scanning room code..." />;
  if (error || !bundle) return <StateScreen message={error ?? "Room unavailable."} />;

  const isHost = user?.id === bundle.battle.hostUserId;
  const enoughOperators = bundle.players.length >= 4;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <BattleHeader battle={bundle.battle} phase={phase ?? undefined} />
      <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
        <Panel label={`Operators // ${bundle.players.length} / ${bundle.battle.maxPlayers}`}>
          <div className="lobby-scan mb-5 flex items-center justify-between border border-blood/40 bg-theater p-3">
            <span className="text-[11px] uppercase tracking-[0.2em] text-alert">
              {enoughOperators ? "Roster Complete // Awaiting Incision" : "Recruiting Operators"}
            </span>
            <span className="flex gap-1">
              {[0, 1, 2].map((dot) => (
                <span
                  className="size-1.5 animate-pulse rounded-full bg-alert"
                  key={dot}
                  style={{ animationDelay: `${dot * 180}ms` }}
                />
              ))}
            </span>
          </div>
          <div className="space-y-2">
            {bundle.players.map((player, index) => (
              <div className="flex items-center justify-between border border-blood/35 bg-theater p-3" key={player.id}>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-alert">OP-{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-sm uppercase tracking-[0.14em]">{player.displayName}</span>
                </div>
                {player.userId === bundle.battle.hostUserId ? (
                  <span className="text-[10px] uppercase tracking-[0.2em] text-gold">Host</span>
                ) : (
                  <span className="text-[10px] uppercase tracking-[0.2em] text-monitor">Ready</span>
                )}
              </div>
            ))}
            {Array.from({ length: Math.max(0, bundle.battle.maxPlayers - bundle.players.length) }, (_, index) => (
              <div
                className="flex items-center justify-between border border-dashed border-blood/25 bg-theater/40 p-3 text-muted/50"
                key={`empty-${index}`}
              >
                <span className="text-xs uppercase tracking-[0.15em]">
                  OP-{String(bundle.players.length + index + 1).padStart(2, "0")} {"//"} Empty Chair
                </span>
                <span className="animate-blink text-[10px] uppercase tracking-[0.2em]">Open</span>
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-blood/30 pt-5">
            <p className="mb-4 text-xs leading-relaxed text-muted">
              Blind medal voting requires four operators: three opponents to receive Gold, Silver, and Bronze.
            </p>
            {actionError ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{actionError}</p> : null}
            {isHost ? (
              <div className="flex flex-wrap gap-3">
                <ArcadeButton disabled={!enoughOperators || busy} onClick={begin}>
                  {busy ? "Starting..." : enoughOperators ? "Start Procedure" : "Awaiting Operators"}
                </ArcadeButton>
                <ArcadeButton disabled={busy} onClick={leave} variant="quiet">
                  Cancel Room
                </ArcadeButton>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted">Waiting for host command...</p>
                <ArcadeButton disabled={busy} onClick={leave} variant="quiet">
                  Leave Room
                </ArcadeButton>
              </div>
            )}
          </div>
        </Panel>
        <div className="space-y-5">
          <AgentHostPanel bundle={bundle} phase={phase} />
          <Panel label="Prompt On Seal">
            <p className="text-base leading-relaxed text-bone">{bundle.battle.prompt}</p>
            <p className="mt-4 text-xs text-muted">
              Clock: {String(Math.floor(bundle.battle.durationSeconds / 60)).padStart(2, "0")}:
              {String(bundle.battle.durationSeconds % 60).padStart(2, "0")} / Mutation arrives halfway.
            </p>
          </Panel>
          <Panel label="Sterile Kit Preview">
            <KitPreview compact kit={bundle.kit} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
