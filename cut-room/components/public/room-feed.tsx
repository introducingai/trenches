"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { postBattleMessage } from "@/lib/game/service";
import type { BattleBundle, BattleStatus } from "@/lib/game/types";

const dots = ["bg-alert", "bg-monitor", "bg-gold", "bg-[#9f7aea]"];

type FeedEntry = {
  id: string;
  at: string;
  kind: "activity" | "chat" | "stage";
  actor?: string;
  text: string;
};

export function RoomFeed({
  bundle,
  phase,
  userId,
  onChanged,
}: {
  bundle: BattleBundle;
  phase: BattleStatus | null;
  userId?: string | null;
  onChanged?: () => void | Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const players = bundle.players.filter((player) => !player.userId.startsWith("fake:"));
  const playerByUserId = new Map(players.map((player) => [player.userId, player]));
  const readyCount = players.filter((player) => player.ready).length;
  const submissions = bundle.submissions
    .filter((submission) => playerByUserId.has(submission.userId))
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const voterIds = [...new Set(bundle.votes.map((vote) => vote.voterId))]
    .filter((candidate) => playerByUserId.has(candidate));
  const canChat = Boolean(userId && playerByUserId.has(userId));
  const progress = phase === "waiting"
    ? `${readyCount}/${players.length} ready`
    : phase === "creating" || phase === "mutation_revealed" || phase === "submitting_locked"
      ? `${submissions.length}/${players.length} submissions`
      : phase === "voting"
        ? `${voterIds.length}/${submissions.length} ballots`
        : phase === "reveal" || phase === "finished"
          ? `${bundle.votes.length} medal votes counted`
          : `${players.length} joined`;

  const entries = (() => {
    const next: FeedEntry[] = [];
    for (const player of players) {
      next.push({
        id: `joined-${player.id}`,
        at: player.joinedAt,
        kind: "activity",
        actor: player.displayName,
        text: player.userId === bundle.battle.hostUserId ? "opened the room" : "joined the room",
      });
      if (player.ready && player.readyAt) {
        next.push({ id: `ready-${player.id}`, at: player.readyAt, kind: "activity", actor: player.displayName, text: "is ready" });
      }
    }
    for (const submission of submissions) {
      next.push({
        id: `submitted-${submission.id}`,
        at: submission.submittedAt,
        kind: "activity",
        actor: playerByUserId.get(submission.userId)?.displayName,
        text: "submitted a meme",
      });
    }
    for (const voterId of voterIds) {
      const firstVote = bundle.votes
        .filter((vote) => vote.voterId === voterId)
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt))[0];
      if (firstVote) {
        next.push({
          id: `voted-${voterId}`,
          at: firstVote.createdAt,
          kind: "activity",
          actor: playerByUserId.get(voterId)?.displayName,
          text: "locked a ballot",
        });
      }
    }
    for (const message of bundle.messages ?? []) {
      if (!playerByUserId.has(message.userId)) continue;
      next.push({
        id: `message-${message.id}`,
        at: message.createdAt,
        kind: "chat",
        actor: playerByUserId.get(message.userId)?.displayName,
        text: message.body,
      });
    }
    const round = bundle.battle.roundNumber ?? 1;
    if (bundle.battle.startsAt) next.push({ id: `round-${round}-started`, at: bundle.battle.startsAt, kind: "stage", text: `Round ${round} started` });
    if (bundle.battle.votingStartsAt) next.push({ id: `round-${round}-voting`, at: bundle.battle.votingStartsAt, kind: "stage", text: "Voting opened" });
    if (bundle.battle.finishedAt) next.push({ id: `round-${round}-finished`, at: bundle.battle.finishedAt, kind: "stage", text: `Round ${round} completed` });
    return next.sort((left, right) => left.at.localeCompare(right.at));
  })();

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!canChat || !message || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await postBattleMessage(bundle.battle.id, message);
      setDraft("");
      await onChanged?.();
    } catch (cause) {
      setSendError(cause instanceof Error ? cause.message : "Could not send message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <aside className="room-feed site-shell relative flex min-h-0 flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#27251f]/95">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-white/45">Room feed + chat</p>
          <p className="mt-1 text-xs font-bold text-bone">{players.length} participant{players.length === 1 ? "" : "s"} joined</p>
        </div>
        <div className="flex -space-x-1.5" aria-label="Joined players">
          {players.slice(0, 4).map((player, index) => (
            <span className={`grid h-7 w-7 place-items-center rounded-full border-2 border-[#111014] text-[9px] font-black text-theater ${dots[index % dots.length]}`} key={player.id} title={player.displayName}>
              {player.displayName.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3 text-xs leading-relaxed" aria-live="polite">
        {entries.map((entry) => <FeedLine entry={entry} key={entry.id} />)}
        {!entries.length ? <p className="rounded-2xl bg-white/[.035] px-3 py-4 text-center text-white/40">Room activity and player messages will appear here.</p> : null}
      </div>

      <div className="border-t border-white/10 p-3">
        <form className="flex min-w-0 gap-2" onSubmit={sendMessage}>
          <label className="sr-only" htmlFor={`room-chat-${bundle.battle.id}`}>Message the room</label>
          <input
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-bone outline-none placeholder:text-white/30 focus:border-[#cb9973]/70 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!canChat || sending}
            id={`room-chat-${bundle.battle.id}`}
            maxLength={280}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={canChat ? "Message the room…" : "Join the room to chat"}
            value={draft}
          />
          <button className="rounded-xl bg-[#cb9973] px-3 text-[10px] font-black uppercase tracking-[.1em] text-white disabled:opacity-35" disabled={!canChat || !draft.trim() || sending} type="submit">
            {sending ? "…" : "Send"}
          </button>
        </form>
        {sendError ? <p className="mt-2 text-[10px] text-alert">{sendError}</p> : null}
        <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[10px]">
          <span className="font-black uppercase tracking-[.12em] text-white/30">Stage progress</span>
          <span className="font-bold text-[#eab183]">{progress}</span>
        </div>
      </div>
    </aside>
  );
}

function FeedLine({ entry }: { entry: FeedEntry }) {
  const time = new Date(entry.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (entry.kind === "stage") {
    return <p className="flex items-center justify-between gap-3 rounded-2xl bg-[#cb9973]/10 px-3 py-2.5 font-bold text-[#e1c5a5]"><span>{entry.text}</span><time className="text-[9px] text-white/30">{time}</time></p>;
  }
  return (
    <div className={`rounded-2xl px-3 py-2.5 ${entry.kind === "chat" ? "border border-white/10 bg-white/[.055]" : "bg-white/[.025]"}`}>
      <p className="flex items-start justify-between gap-3">
        <span className={entry.kind === "chat" ? "text-bone" : "text-white/50"}>
          {entry.actor ? <strong className="mr-1 text-bone">{entry.actor}</strong> : null}
          {entry.text}{entry.kind === "activity" ? " ✓" : ""}
        </span>
        <time className="shrink-0 text-[9px] text-white/25">{time}</time>
      </p>
    </div>
  );
}
