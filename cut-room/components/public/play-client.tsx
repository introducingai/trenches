"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArcadeButton, ArcadeLink } from "@/components/ui/arcade-button";
import { listOpenBattles } from "@/lib/game/service";
import { getAvailableKits } from "@/lib/game/service";
import type { BattleBundle, Kit } from "@/lib/game/types";

function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PlayClient() {
  const [battles, setBattles] = useState<BattleBundle[]>([]);
  const [featured, setFeatured] = useState<Kit | null>(null);
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listOpenBattles()
      .then(setBattles)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load open battles."));
    getAvailableKits().then((kits) => setFeatured(kits[0] ?? null)).catch(() => undefined);
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-10">
      <section className="mb-8 grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="site-shell relative overflow-hidden rounded-[30px] border border-white/10 bg-[#27251f] p-6 sm:p-9">
          <span className="absolute -right-8 -top-8 size-40 rounded-full bg-[#cb9973]/15 blur-2xl" />
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#eab183]">Play Meme Surgery</p>
          <h1 className="max-w-3xl text-5xl font-black uppercase leading-[.88] tracking-[-0.06em] text-bone sm:text-7xl">
            Same kit.<br /><span className="text-[#cb9973]">Best meme wins.</span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/50">Join an invite with a code or open a private room in seconds. No account ceremony.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ArcadeLink href="/create">Create Private Room</ArcadeLink>
            <ArcadeLink href="/editor-lab" variant="quiet">Try Editor</ArcadeLink>
          </div>
        </div>
        <aside className="site-shell relative rounded-[30px] border border-[#cb9973]/30 bg-[#302c26] p-6">
          <span className="mb-5 grid size-11 place-items-center rounded-[14px] bg-[#cb9973] text-xl text-[#181715]">↗</span>
          <p className="mb-3 text-xs font-black uppercase tracking-[0.16em] text-[#e1c5a5]">Join with code</p>
          <input
            className="machine-input mb-3 px-3 py-3 text-lg uppercase"
            maxLength={6}
            onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
            placeholder="ROOM42"
            value={roomCode}
          />
          <Link href={roomCode ? `/join?code=${encodeURIComponent(roomCode)}` : "/play"}>
            <ArcadeButton className="w-full" disabled={roomCode.length < 6} type="button">Join Room</ArcadeButton>
          </Link>
          {featured ? (
            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/35">Tonight's shared kit</p>
              <h2 className="mt-2 text-xl font-black uppercase text-bone">{featured.name}</h2>
              <p className="mt-2 text-sm text-muted">{featured.description}</p>
            </div>
          ) : null}
        </aside>
      </section>

      {error ? <p className="mb-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl font-black uppercase tracking-[-0.02em] text-bone">Open rooms</h2>
          <span className="text-xs uppercase tracking-[0.16em] text-muted">{battles.length} live</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {battles.map((bundle) => {
            const joinable = bundle.battle.status === "waiting";
            return (
              <article className="site-shell relative rounded-[24px] border border-white/10 bg-[#27251f] p-5" key={bundle.battle.id}>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-alert">{bundle.battle.isRanked ? "Ranked" : "Casual"}</p>
                    <h3 className="mt-2 text-xl font-black uppercase text-bone">{bundle.battle.title}</h3>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1 text-[10px] uppercase text-muted">{bundle.battle.status}</span>
                </div>
                <p className="line-clamp-2 min-h-10 text-sm text-muted">{bundle.battle.prompt}</p>
                <div className="my-5 grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-[0.12em] text-muted">
                  <span className="rounded-xl border border-white/10 bg-white/[.03] p-2">{bundle.players.length}/{bundle.battle.maxPlayers}</span>
                  <span className="rounded-xl border border-white/10 bg-white/[.03] p-2">{clock(bundle.battle.durationSeconds)}</span>
                  <span className="rounded-xl border border-white/10 bg-white/[.03] p-2">{bundle.kit.name.slice(0, 12)}</span>
                </div>
                <ArcadeLink href={`/battle/${bundle.battle.roomCode}`} variant={joinable ? "secondary" : "quiet"}>
                  {joinable ? "Join" : "Watch"}
                </ArcadeLink>
              </article>
            );
          })}
          {!battles.length ? (
            <div className="rounded-[24px] border border-dashed border-white/15 bg-white/[.02] p-8 text-center md:col-span-2 xl:col-span-3">
              <p className="text-sm font-bold text-muted">No public rooms right now. Private links still work.</p>
              <ArcadeLink className="mt-5" href="/create">Create Room</ArcadeLink>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
