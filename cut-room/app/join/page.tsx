"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { residentInfo, validResident } from "@/lib/game/resident";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { ensureGuestUser, setGuestDisplayName } from "@/lib/game/guest";
import { joinBattle } from "@/lib/game/service";

export default function JoinPage() {
  const router = useRouter();
  const [resident,setResident] = useState<string | null>(null);
  useEffect(() => {
    const q=new URLSearchParams(location.search);
    setResident(validResident(q.get("character")+"-"+q.get("fit")));
  }, []);
  const portrait=residentInfo(resident);
  const searchParams = useSearchParams();
  const [roomCode, setRoomCode] = useState(() => (searchParams.get("code") ?? "").toUpperCase());
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const identity = await ensureGuestUser();
      const user = { ...identity, resident, displayName: setGuestDisplayName(displayName) };
      const battle = await joinBattle(roomCode, user);
      router.push(`/battle/${battle.roomCode}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not enter room.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-3 py-6 sm:px-6 sm:py-12">
      <section className="site-shell relative rounded-[30px] border border-white/10 bg-[#27251f] p-5 shadow-[0_28px_90px_rgba(0,0,0,.35)] sm:p-8">
        <div className="mb-8">
          <span className="mb-5 grid size-12 rotate-[-5deg] place-items-center rounded-[15px] bg-[#eab183] text-2xl text-[#181715] shadow-[4px_4px_0_#cb9973]">↗</span>
          <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#cb9973]">Private match</p>
          <h1 className="mt-3 text-4xl font-black uppercase leading-none tracking-[-.055em] text-[#fff7e8] sm:text-6xl">Enter the room.</h1>
          <p className="mt-4 text-sm leading-relaxed text-white/55">Paste the room code from your invite. Your name and seat are created automatically.</p>
        </div>
        {portrait && <figure className="mb-4 flex items-center gap-3"><img width={64} height={64} src={portrait.image} alt="" /><figcaption>Your character · {portrait.label}</figcaption></figure>}
      <form className="space-y-5" onSubmit={join}>
          <label className="block">
            <span className="mb-2 block text-[10px] font-black uppercase tracking-[.18em] text-white/45">Player name</span>
            <input autoFocus className="machine-input min-h-14 text-base" maxLength={30} onChange={(event) => setDisplayName(event.target.value)} placeholder="Your name" required value={displayName} />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] font-black uppercase tracking-[.18em] text-white/45">Room code</span>
            <input
              className="machine-input min-h-16 text-center text-2xl font-black uppercase tracking-[0.32em]"
              maxLength={6}
              minLength={6}
              placeholder="TR14GE"
              required
              value={roomCode}
              onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
            />
          </label>
          {error ? <p className="rounded-[14px] border border-[#cb9973]/50 bg-[#cb9973]/10 p-3 text-sm text-[#e1c5a5]">{error}</p> : null}
          <ArcadeButton className="w-full" disabled={busy} type="submit">
            {busy ? "Joining..." : "Join match"}
          </ArcadeButton>
        </form>
        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-5 text-center text-[9px] font-black uppercase tracking-[.1em] text-white/35">
          <span>No login</span><span>Same kit</span><span>3 min round</span>
        </div>
      </section>
    </main>
  );
}
