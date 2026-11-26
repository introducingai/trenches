"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { calculateRanking, hasScoredResult } from "@/lib/game/ranking";
import type { BattleBundle, BattleStatus } from "@/lib/game/types";

type HostLine = {
  id: string;
  text: string;
  at: string;
};

const genericTaunts = [
  "Operators, scrub in.",
  "The kit is contaminated.",
  "This caption has malpractice potential.",
  "The patient is rejecting minimalism.",
  "I have seen cleaner charts in a printer jam.",
  "Someone check if the pixels signed consent.",
  "Good news: the image still has a pulse.",
];

const phaseTaunts: Partial<Record<BattleStatus, string[]>> = {
  waiting: ["Operators, scrub in.", "The theater is open. Bad taste is sterile today."],
  countdown: ["Hands above the table. The clock has teeth.", "Incision begins when the timer blinks."],
  creating: ["The kit is contaminated.", "Cut fast. The culture sample is unstable."],
  mutation_revealed: ["Mutation incoming.", "Protocol interrupt. Make it worse with intent."],
  submitting_locked: ["Scalpels down. The tray is sealed.", "No more edits. The patient has left the browser."],
  voting: ["Gold medal assigned. The patient may survive.", "Blind voting is open. Judge without mercy."],
  reveal: ["Results incoming. Please do not breathe on the specimens."],
  finished: ["Winner declared. Culture has not fully died.", "Case archived. The symptoms are permanent."],
  cancelled: ["Procedure cancelled. The room has been disinfected."],
};

function pick(lines: string[], seed: string) {
  const total = Array.from(seed).reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return lines[total % lines.length];
}

function hostName(roomCode: string) {
  const names = ["Dr. Null", "Nurse.EXE", "Clipart Surgeon", "The Red Cursor", "Protocol Anesthetist"];
  return pick(names, roomCode);
}

function clock(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function avatarInitials(name: string) {
  return name
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

export function AgentHostPanel({
  bundle,
  phase,
  compact = false,
}: {
  bundle: BattleBundle;
  phase?: BattleStatus | null;
  compact?: boolean;
}) {
  const activePhase = phase ?? bundle.battle.status;
  const name = hostName(bundle.battle.roomCode);
  const storageKey = `meme-surgery:agent-host:${bundle.battle.id}`;
  const [feed, setFeed] = useState<HostLine[]>([]);
  const seenEvents = useRef<Set<string>>(new Set());
  const ranking = useMemo(() => calculateRanking(bundle), [bundle]);
  const winner = hasScoredResult(bundle) ? ranking[0] : undefined;

  useEffect(() => {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      setFeed([{ id: "boot", text: "Operators, scrub in.", at: new Date().toISOString() }]);
      seenEvents.current.add("boot");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as HostLine[];
      setFeed(parsed);
      seenEvents.current = new Set(parsed.map((line) => line.id));
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!feed.length) return;
    window.localStorage.setItem(storageKey, JSON.stringify(feed.slice(0, 18)));
  }, [feed, storageKey]);

  const addLine = useCallback((id: string, text: string) => {
    if (seenEvents.current.has(id)) return;
    seenEvents.current.add(id);
    setFeed((current) => [{ id, text, at: new Date().toISOString() }, ...current].slice(0, 18));
  }, []);

  useEffect(() => {
    addLine(`phase:${activePhase}`, pick(phaseTaunts[activePhase] ?? genericTaunts, `${bundle.battle.id}:${activePhase}`));
    if (activePhase === "mutation_revealed") {
      addLine("mutation", `Mutation incoming. ${bundle.battle.mutationRule}`);
    }
    if (activePhase === "voting") {
      addLine("voting-started", "Voting started. The masks are on.");
    }
  }, [activePhase, addLine, bundle.battle.id, bundle.battle.mutationRule]);

  useEffect(() => {
    addLine(`players:${bundle.players.length}`, `${bundle.players.length} operator${bundle.players.length === 1 ? "" : "s"} in theater.`);
  }, [addLine, bundle.players.length]);

  useEffect(() => {
    if (!bundle.submissions.length) return;
    addLine(`submissions:${bundle.submissions.length}`, "Specimen received. The tray is getting interesting.");
  }, [addLine, bundle.submissions.length]);

  useEffect(() => {
    if (!bundle.votes.length) return;
    addLine(`votes:${bundle.votes.length}`, "Gold medal assigned. The patient may survive.");
  }, [addLine, bundle.votes.length]);

  useEffect(() => {
    if (!winner) return;
    addLine(
      `winner:${winner.submission.id}`,
      `Winner declared. ${winner.player?.displayName ?? "Anonymous Surgeon"} kept culture on life support.`,
    );
  }, [addLine, winner]);

  function generateTaunt() {
    const pool = [
      ...(phaseTaunts[activePhase] ?? []),
      ...genericTaunts,
      bundle.submissions.length ? "This specimen has dangerous charisma." : "No specimen yet. The table is judging you.",
      bundle.votes.length ? "The medals are entering the bloodstream." : "The medals are still cold.",
    ];
    addLine(`manual:${Date.now()}`, pick(pool, `${Date.now()}:${bundle.battle.roomCode}:${feed.length}`));
  }

  return (
    <Panel className={compact ? "py-4" : ""} label="Agent Host Mode">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center border border-alert/60 bg-alert/10 text-sm font-bold uppercase tracking-[0.12em] text-alert shadow-pulse">
          {avatarInitials(name)}
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-bone">{name}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">
            Host feed {"//"} {bundle.kit.name}
          </p>
        </div>
      </div>
      <ArcadeButton className="mb-4 w-full px-3 py-2" onClick={generateTaunt} type="button" variant="secondary">
        Generate Taunt
      </ArcadeButton>
      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {feed.map((line) => (
          <div className="border border-blood/35 bg-theater/80 p-3" key={line.id}>
            <p className="text-xs leading-relaxed text-bone">{line.text}</p>
            <p className="mt-2 text-[9px] uppercase tracking-[0.14em] text-muted">{clock(line.at)}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}
