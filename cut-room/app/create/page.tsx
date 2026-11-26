"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { residentInfo, validResident } from "@/lib/game/resident";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { kitSafetyWarning, restrictedAssetsForRoom } from "@/lib/game/asset-safety";
import { ensureGuestUser, setGuestDisplayName } from "@/lib/game/guest";
import { createBattle, getAvailableKits } from "@/lib/game/service";
import { calculateRoomEconomy, DEVNET_RAKE_BPS, formatSol, LAMPORTS_PER_SOL } from "@/lib/game/economy";
import { CHAIN_GOBLIN_KIT_ID } from "@/lib/game/demo";
import { createDevnetEscrow, saveDevnetEscrowSecret } from "@/lib/solana/devnet-wallet";
import type { Kit } from "@/lib/game/types";

export default function CreatePage() {
  const router = useRouter();
  const [resident,setResident] = useState<string | null>(null);
  useEffect(() => {
    const q=new URLSearchParams(location.search);
    setResident(validResident(q.get("character")+"-"+q.get("fit")));
  }, []);
  const portrait=residentInfo(resident);
  const [kits, setKits] = useState<Kit[]>([]);
  const [kitId, setKitId] = useState("");
  const [title, setTitle] = useState("Private Meme Surgery");
  const [hostName, setHostName] = useState("Host");
  const [prompt, setPrompt] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(180);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [minimumPlayers, setMinimumPlayers] = useState(2);
  const [votingSeconds, setVotingSeconds] = useState(90);
  const [mode, setMode] = useState<"casual" | "devnet_wager">("casual");
  const [entryFeeSol, setEntryFeeSol] = useState(0.1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedKit = useMemo(() => kits.find((kit) => kit.id === kitId), [kitId, kits]);
  const isWager = mode === "devnet_wager";
  const entryFeeLamports = Math.round(entryFeeSol * LAMPORTS_PER_SOL);
  const economyPreview = calculateRoomEconomy(entryFeeLamports, isWager ? minimumPlayers : maxPlayers, DEVNET_RAKE_BPS);
  const excludedAssets = selectedKit ? restrictedAssetsForRoom(selectedKit, { isRanked: false, isWager, testMode: true }) : [];
  const warning = selectedKit ? kitSafetyWarning(selectedKit) : null;

  useEffect(() => {
    getAvailableKits()
      .then((available) => {
        setKits(available);
        const defaultKit = available.find((kit) => kit.id === CHAIN_GOBLIN_KIT_ID) ?? available[0];
        setKitId(defaultKit?.id ?? "");
        setPrompt(defaultKit?.prompts[0] ?? "Make the internet look medically unwell.");
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load themes."));
  }, []);

  function randomPrompt() {
    if (!selectedKit?.prompts.length) return;
    setPrompt(selectedKit.prompts[Math.floor(Math.random() * selectedKit.prompts.length)]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const identity = await ensureGuestUser();
      const user = { ...identity, resident, displayName: setGuestDisplayName(hostName) };
      const escrow = isWager ? createDevnetEscrow() : null;
      const battle = await createBattle({
        title,
        prompt,
        durationSeconds,
        maxPlayers: isWager ? 4 : maxPlayers,
        kitId,
        isRanked: false,
        isWager,
        minimumPlayers: isWager ? 4 : minimumPlayers,
        votingSeconds,
        testMode: true,
        economyMode: isWager ? "devnet_wager" : "free",
        entryFeeLamports: isWager ? entryFeeLamports : 0,
        rakeBps: isWager ? DEVNET_RAKE_BPS : 0,
        escrowAddress: escrow?.address ?? null,
      }, user);
      if (escrow) saveDevnetEscrowSecret(battle.id, escrow.secretKey);
      router.push(`/battle/${battle.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create battle.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-10">
      <section className="site-shell relative mb-4 rounded-[30px] border border-white/10 bg-[#27251f] p-6 sm:p-9">
        <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#eab183]">Private match</p>
        <h1 className="max-w-3xl text-4xl font-black uppercase leading-[.92] tracking-[-0.055em] text-[#fff7e8] sm:text-6xl">Create. Share URL. Play.</h1>
        <p className="mt-4 max-w-xl text-sm text-white/50">Four players, one shared kit, three minutes. The proven setup is already selected.</p>
      </section>

      {portrait && <figure className="mb-4 flex items-center gap-3"><img width={64} height={64} src={portrait.image} alt="" /><figcaption>Your character · {portrait.label}</figcaption></figure>}
      <form className="grid gap-5 lg:grid-cols-[1fr_340px]" onSubmit={submit}>
        <div className="site-shell relative space-y-4 rounded-[26px] border border-white/10 bg-[#27251f] p-5 sm:p-6">
          <label className="block">
            <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-white/45">Your player name</span>
            <input className="machine-input px-3 py-3 text-base" maxLength={30} onChange={(event) => setHostName(event.target.value)} required value={hostName} />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-white/45">Room name</span>
            <input className="machine-input px-3 py-3 text-base" maxLength={80} onChange={(event) => setTitle(event.target.value)} required value={title} />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-white/45">Shared image kit</span>
            <select
              className="machine-input px-3 py-3 text-base"
              onChange={(event) => {
                const nextKit = kits.find((kit) => kit.id === event.target.value);
                setKitId(event.target.value);
                if (nextKit?.prompts[0]) setPrompt(nextKit.prompts[0]);
              }}
              required
              value={kitId}
            >
              {kits.map((kit) => <option key={kit.id} value={kit.id}>{kit.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-white/45">Challenge</span>
            <textarea className="machine-input min-h-28 resize-none px-3 py-3 text-base" maxLength={240} onChange={(event) => setPrompt(event.target.value)} required value={prompt} />
          </label>
          <ArcadeButton onClick={randomPrompt} type="button" variant="quiet">Give me another</ArcadeButton>
        </div>

        <aside className="space-y-4">
          <div className="site-shell relative rounded-[26px] border border-white/10 bg-[#27251f] p-5">
            <p className="mb-4 text-xs font-black uppercase tracking-[.12em] text-[#e1c5a5]">Match settings</p>
            <label className="mb-4 block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-muted">Mode</span>
              <select className="machine-input px-3 py-3 text-base" onChange={(event) => setMode(event.target.value as typeof mode)} value={mode}>
                <option value="casual">Private test room</option>
                <option value="devnet_wager">Devnet PvP wager</option>
              </select>
            </label>
            <label className="mb-4 block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-muted">Round time</span>
              <select className="machine-input px-3 py-3 text-base" onChange={(event) => setDurationSeconds(Number(event.target.value))} value={durationSeconds}>
                <option value={60}>1 minute</option>
                <option value={180}>3 minutes</option>
                <option value={300}>5 minutes</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-muted">Players</span>
              <input className="machine-input px-3 py-3 text-base" disabled={isWager} max={8} min={2} onChange={(event) => setMaxPlayers(Number(event.target.value))} type="number" value={isWager ? 4 : maxPlayers} />
              {isWager ? <span className="mt-2 block text-[10px] text-white/35">Up to four seats can join this devnet room.</span> : null}
            </label>
            <label className="mt-4 block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-muted">Players needed to start</span>
              <select className="machine-input px-3 py-3 text-base" onChange={(event) => setMinimumPlayers(Number(event.target.value))} value={minimumPlayers}>
                <option value={2}>2 players</option><option value={3}>3 players</option><option value={4}>4 players</option>
              </select>
              {isWager && minimumPlayers < 4 ? <span className="mt-2 block text-[10px] text-[#e1c5a5]">Devnet smoke-test mode. Four submissions remain the canonical scored match.</span> : null}
            </label>
            {isWager ? (
              <div className="mt-5 rounded-[20px] border border-[#eab183]/35 bg-[#eab183]/[.06] p-4">
                <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#eab183]">Solana devnet only</p>
                <label className="mt-4 block">
                  <span className="mb-2 block text-[10px] font-black uppercase tracking-[.14em] text-white/45">Entry tier</span>
                  <select className="machine-input px-3 py-3 text-base" onChange={(event) => setEntryFeeSol(Number(event.target.value))} value={entryFeeSol}>
                    <option value={0.025}>0.025 SOL · low</option>
                    <option value={0.1}>0.1 SOL · standard</option>
                    <option value={0.5}>0.5 SOL · high</option>
                  </select>
                </label>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <span className="text-white/45">Starting pot · {minimumPlayers} seats</span><strong className="text-right text-bone">{formatSol(economyPreview.grossLamports)} SOL</strong>
                  <span className="text-white/45">Creator treasury</span><strong className="text-right text-[#eab183]">{formatSol(economyPreview.rakeLamports)} SOL</strong>
                  <span className="text-white/45">Payout split</span><strong className="text-right text-[#e1c5a5]">{minimumPlayers === 2 ? "70 / 30" : "60 / 30 / 10"}</strong>
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-white/40">Test SOL has no cash value. Keep this host browser open through settlement.</p>
              </div>
            ) : null}
            <label className="mt-4 block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-muted">Voting time</span>
              <select className="machine-input px-3 py-3 text-base" onChange={(event) => setVotingSeconds(Number(event.target.value))} value={votingSeconds}>
                <option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={90}>90 seconds</option>
              </select>
            </label>
          </div>

          <details className="rounded-[22px] border border-white/10 bg-[#27251f] p-5">
            <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.16em] text-muted">More options</summary>
            <p className="mt-4 text-sm text-muted">Devnet rooms test the economic loop only. Mainnet stays disabled until escrow, judging and anti-collusion systems are production-ready.</p>
            {!isWager && warning ? <p className="mt-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs text-gold">{warning}</p> : null}
            {isWager && excludedAssets.length ? <p className="mt-3 rounded-xl border border-[#eab183]/30 bg-[#eab183]/[.06] p-3 text-xs text-[#eab183]">{excludedAssets.length} uncleared reference asset{excludedAssets.length === 1 ? "" : "s"} will be omitted automatically. They no longer block the room.</p> : null}
          </details>

          {error ? <p className="rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
          <ArcadeButton className="w-full" disabled={busy || !kitId} type="submit">
            {busy ? "Opening room..." : isWager ? `Create ${entryFeeSol} SOL room` : "Create room"}
          </ArcadeButton>
        </aside>
      </form>
    </main>
  );
}
