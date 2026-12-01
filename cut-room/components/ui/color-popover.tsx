"use client";

import { useRef, useState } from "react";
import { PopupDialog } from "@/components/ui/popup-dialog";

export const EXTENDED_COLORS = [
  ["#f4ecdf", "Bone"],
  ["#17171a", "Ink"],
  ["#e6384f", "Surgical red"],
  ["#f4c84a", "Gold"],
  ["#c9ff38", "Acid"],
  ["#a979ff", "Violet"],
  ["#31d7ff", "Electric blue"],
  ["#2563eb", "Cobalt"],
  ["#10b981", "Mint"],
  ["#ff7139", "Orange"],
  ["#ff5d8f", "Pink"],
  ["#e879f9", "Magenta"],
  ["#ffffff", "White"],
  ["#94a3b8", "Slate"],
] as const;

export function ColorPopover({
  color,
  label,
  onSelect,
}: {
  color: string;
  label: string;
  onSelect: (color: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function select(nextColor: string) {
    onSelect(nextColor);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        aria-expanded={open}
        aria-label={`More ${label.toLowerCase()} colors`}
        aria-haspopup="dialog"
        ref={trigger}
        className="grid size-10 place-items-center rounded-full border-2 border-dashed border-white/35 bg-white/[.06] text-xl font-black text-bone transition hover:border-[#d6a67f] hover:text-[#d9b08d]"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        +
      </button>
      {open ? (
        <PopupDialog anchor={trigger} label={`More ${label.toLowerCase()} colors`} onDismiss={() => setOpen(false)}>
        <div className="w-56 rounded-[16px] border border-white/15 bg-[#211f1b] p-3 shadow-[0_20px_60px_rgba(0,0,0,.55)]">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[9px] font-black uppercase tracking-[.14em] text-white/50">More {label} colors</p>
            <button aria-label="Close colors" className="grid size-7 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white" onClick={() => setOpen(false)} type="button">×</button>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {EXTENDED_COLORS.map(([entry, name]) => (
              <button
                aria-label={`${name} ${label.toLowerCase()}`}
                aria-pressed={color.toLowerCase() === entry.toLowerCase()}
                className={`size-7 rounded-full border-2 transition hover:scale-110 ${color.toLowerCase() === entry.toLowerCase() ? "border-[#eab183] ring-2 ring-[#eab183]/25" : "border-white/20"}`}
                key={entry}
                onClick={() => select(entry)}
                style={{ backgroundColor: entry }}
                title={name}
                type="button"
              />
            ))}
          </div>
          <label className="mt-3 flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/15 px-3 text-[9px] font-black uppercase tracking-[.12em] text-white/60">
            Custom color
            <input aria-label={`Custom ${label.toLowerCase()} color`} className="h-7 w-10 cursor-pointer border-0 bg-transparent p-0" onChange={(event) => select(event.currentTarget.value)} type="color" value={color} />
          </label>
        </div>
        </PopupDialog>
      ) : null}
    </div>
  );
}
