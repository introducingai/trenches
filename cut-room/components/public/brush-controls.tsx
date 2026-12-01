"use client";

import { useRef, useState } from "react";
import { ColorPopover } from "@/components/ui/color-popover";
import { PopupDialog } from "@/components/ui/popup-dialog";

const colors = ["#111111", "#ffffff", "#c9ff38", "#a979ff"];
const sizes = [6, 12, 22, 36, 56];

export function BrushControls({
  color,
  drawMode,
  onColor,
  onDrawMode,
  onFill,
  onSize,
  onUndo,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  size,
}: {
  color: string;
  drawMode: boolean;
  onColor: (color: string) => void;
  onDrawMode: (active: boolean) => void;
  onFill: (color: string) => void;
  onSize: (size: number) => void;
  onUndo: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  size: number;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const sizeTrigger = useRef<HTMLButtonElement>(null);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  if (!open) {
    if (hideTrigger) return null;
    return (
      <div className="mt-3 flex justify-end">
        <button
          aria-expanded="false"
          className={`min-h-11 rounded-xl border px-4 text-[10px] font-black uppercase tracking-[.1em] transition ${drawMode ? "border-[#eab183] bg-[#eab183]/10 text-[#eab183]" : "border-white/15 bg-white/[.04] text-white/70 hover:border-[#cb9973] hover:text-white"}`}
          onClick={() => setOpen(true)}
          type="button"
        >
          + Brush{drawMode ? " · active" : ""}
        </button>
      </div>
    );
  }

  return (
    <section className="relative mt-3 rounded-[18px] border border-white/10 bg-[#211f1b] p-2.5 shadow-[0_14px_40px_rgba(0,0,0,.28)]">
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <p className="text-[10px] font-black uppercase tracking-[.12em] text-white/55">Brush tools</p>
        <button className="rounded-lg border border-white/10 px-2 py-1 text-[9px] font-black uppercase text-white/45 hover:text-white" onClick={() => setOpen(false)} type="button">Close</button>
      </div>
      <div className="flex flex-wrap items-center gap-2 pb-0.5">
        <button
          aria-pressed={drawMode}
          className={`min-h-11 shrink-0 rounded-xl border px-3 text-[10px] font-black uppercase tracking-[.1em] ${drawMode ? "border-[#eab183] bg-[#eab183] text-[#181715]" : "border-white/15 bg-white/[.04] text-white/70"}`}
          onClick={() => onDrawMode(!drawMode)}
          type="button"
        >
          ✎ {drawMode ? "Drawing" : "Brush"}
        </button>
        <div className="flex shrink-0 overflow-hidden rounded-xl border border-white/10">
          {colors.map((entry) => (
            <button
              aria-label={`Brush color ${entry}`}
              className={`grid h-11 w-9 place-items-center border-r border-black/15 last:border-r-0 ${color === entry ? "ring-2 ring-inset ring-white" : ""}`}
              key={entry}
              onClick={() => { onColor(entry); onDrawMode(true); }}
              style={{ backgroundColor: entry }}
              type="button"
            >
              {color === entry ? <span className="h-2 w-2 rounded-full border border-black/40 bg-white" /> : null}
            </button>
          ))}
        </div>
        <ColorPopover color={color} label="Brush" onSelect={(entry) => { onColor(entry); onDrawMode(true); }} />
        <button
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-white/15 px-3 text-[10px] font-black uppercase text-white/75"
          onClick={() => onFill(color)}
          type="button"
        >
          <span className="h-4 w-4 rounded border border-white/50" style={{ backgroundColor: color }} />
          Fill canvas
        </button>
        <div className="relative shrink-0">
          <button
            aria-expanded={sizeOpen}
            aria-label="Choose brush size"
            aria-haspopup="dialog"
            ref={sizeTrigger}
            className="grid h-11 w-12 place-items-center rounded-xl border border-white/15 bg-white/[.05]"
            onClick={() => setSizeOpen((current) => !current)}
            type="button"
          >
            <span className="rounded-full bg-white" style={{ height: Math.max(5, Math.min(24, size / 2)), width: Math.max(5, Math.min(24, size / 2)) }} />
          </button>
          {sizeOpen ? (
            <PopupDialog anchor={sizeTrigger} align="center" label="Choose brush size" onDismiss={() => setSizeOpen(false)}>
            <div className="grid gap-1 rounded-[14px] border border-white/15 bg-[#fff7e8] p-1.5 shadow-2xl">
              {sizes.map((entry) => (
                <button
                  aria-label={`${entry} pixel brush`}
                  className={`grid h-11 w-12 place-items-center rounded-[9px] ${size === entry ? "bg-[#cb9973]" : "hover:bg-black/10"}`}
                  key={entry}
                  onClick={() => { onSize(entry); onDrawMode(true); setSizeOpen(false); }}
                  type="button"
                >
                  <span className="rounded-full bg-[#111]" style={{ height: Math.max(4, Math.min(30, entry / 2)), width: Math.max(4, Math.min(30, entry / 2)) }} />
                </button>
              ))}
            </div>
            </PopupDialog>
          ) : null}
        </div>
        <button className="min-h-11 shrink-0 rounded-xl border border-white/15 px-3 text-[10px] font-black uppercase text-white/65" onClick={onUndo} type="button">
          ↶ Undo stroke
        </button>
      </div>
      <p className="mt-2 px-1 text-[9px] font-bold uppercase tracking-[.1em] text-white/35">
        {drawMode ? "Brush is active — Fill Canvas changes only the protected background" : "Choose a color to draw or fill the protected background"}
      </p>
    </section>
  );
}
