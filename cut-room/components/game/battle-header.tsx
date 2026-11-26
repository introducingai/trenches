import { backendLabel } from "@/lib/game/service";
import type { Battle, BattleStatus } from "@/lib/game/types";
import { StatusLamp } from "@/components/ui/panel";
import { SoundToggle } from "./sound-toggle";

export function BattleHeader({ battle, phase = battle.status }: { battle: Battle; phase?: BattleStatus }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/30 pb-5">
      <div>
        <p className="machine-label mb-2">Room {battle.roomCode}</p>
        <h1 className="text-2xl font-bold uppercase tracking-[0.12em] text-bone sm:text-3xl">
          {battle.title}
        </h1>
      </div>
      <div className="flex flex-wrap gap-4">
        <StatusLamp label={backendLabel()} active />
        {battle.isRanked ? <StatusLamp label="RANKED" active /> : null}
        <StatusLamp label={phase} active={phase !== "cancelled"} />
        <SoundToggle />
      </div>
    </div>
  );
}
