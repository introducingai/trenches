"use client";

import { useEffect, useRef } from "react";
import type { CanvasNode } from "@/lib/game/types";
import { TEXT_FONT_OPTIONS, textFontStack } from "@/lib/game/text-fonts";
import { ColorPopover } from "@/components/ui/color-popover";
import { useEditorStore } from "./editor-store";

const QUICK_TEXT_COLORS = [
  ["#f4ecdf", "Bone"],
  ["#17171a", "Ink"],
  ["#e6384f", "Red"],
  ["#a979ff", "Violet"],
] as const;

export function TextLayerEditor({
  node,
  onDone,
}: {
  node: Extract<CanvasNode, { type: "text" }>;
  onDone?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const setText = useEditorStore((state) => state.setText);
  const setTextFill = useEditorStore((state) => state.setTextFill);
  const setTextFontSize = useEditorStore((state) => state.setTextFontSize);
  const setTextFontFamily = useEditorStore((state) => state.setTextFontFamily);
  const toggleTextStroke = useEditorStore((state) => state.toggleTextStroke);

  useEffect(() => {
    function focusRequested(event: Event) {
      if ((event as CustomEvent<{ id: string }>).detail?.id !== node.id) return;
      inputRef.current?.focus();
      inputRef.current?.select();
    }

    window.addEventListener("meme-surgery:edit-text", focusRequested);
    return () => window.removeEventListener("meme-surgery:edit-text", focusRequested);
  }, [node.id]);

  return (
    <section className="space-y-3 rounded-[16px] border border-[#d6a67f]/35 bg-black/15 p-3" aria-label="Edit selected text">
      <div className="flex items-center justify-between gap-3">
        <label className="text-[10px] font-black uppercase tracking-[.16em] text-[#d9b08d]" htmlFor={`text-layer-${node.id}`}>
          Edit caption
        </label>
        <span className="text-[9px] font-bold tabular-nums text-white/40">{node.text.length}/96</span>
      </div>
      <input
        autoComplete="off"
        className="min-h-11 w-full rounded-xl border border-white/15 bg-black/25 px-3 text-sm font-bold uppercase text-bone outline-none transition focus:border-[#d6a67f] focus:ring-2 focus:ring-[#d6a67f]/20"
        id={`text-layer-${node.id}`}
        maxLength={96}
        onChange={(event) => setText(node.id, event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
            onDone?.();
          }
        }}
        ref={inputRef}
        style={{ fontFamily: textFontStack(node.fontFamily) }}
        value={node.text}
      />
      <div>
        <p className="mb-2 text-[9px] font-black uppercase tracking-[.12em] text-white/50">Font</p>
        <div className="grid grid-cols-3 gap-2">
          {TEXT_FONT_OPTIONS.map((option) => (
            <button
              aria-pressed={(node.fontFamily ?? "Impact") === option.value}
              className={`min-h-12 rounded-xl border px-2 py-2 text-center transition ${(node.fontFamily ?? "Impact") === option.value ? "border-[#eab183] bg-[#eab183]/10 text-[#eab183]" : "border-white/15 text-white/70"}`}
              key={option.value}
              onClick={() => setTextFontFamily(node.id, option.value)}
              style={{ fontFamily: option.stack }}
              type="button"
            >
              <span className="block text-xs font-bold uppercase">{option.label}</span>
              <span className="mt-0.5 block font-sans text-[8px] uppercase text-white/35">{option.description}</span>
            </button>
          ))}
        </div>
      </div>
      <label className="block text-[9px] font-black uppercase tracking-[.12em] text-white/50">
        Size <span className="float-right tabular-nums text-bone">{node.fontSize}px</span>
        <input
          aria-label="Text size"
          className="mt-2 block w-full accent-[#d6a67f]"
          max={96}
          min={14}
          onChange={(event) => setTextFontSize(node.id, Number(event.currentTarget.value))}
          step={1}
          type="range"
          value={node.fontSize}
        />
      </label>
      <div>
        <p className="mb-2 text-[9px] font-black uppercase tracking-[.12em] text-white/50">Color</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_TEXT_COLORS.map(([color, label]) => (
            <button
              aria-label={`${label} text`}
              aria-pressed={node.fill === color}
              className={`grid size-10 place-items-center rounded-full border-2 transition focus:outline-none focus:ring-2 focus:ring-[#d6a67f] ${node.fill === color ? "scale-110 border-[#eab183]" : "border-white/25"}`}
              key={color}
              onClick={() => setTextFill(node.id, color)}
              style={{ backgroundColor: color }}
              title={label}
              type="button"
            >
              {node.fill === color ? <span className="text-sm text-black drop-shadow-[0_1px_0_white]">✓</span> : null}
            </button>
          ))}
          <ColorPopover color={node.fill} label="Text" onSelect={(color) => setTextFill(node.id, color)} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          aria-pressed={node.strokeEnabled}
          className={`min-h-11 rounded-xl border px-3 text-[10px] font-black uppercase tracking-[.1em] transition ${node.strokeEnabled ? "border-[#eab183] bg-[#eab183]/10 text-[#eab183]" : "border-white/15 text-white/65"}`}
          onClick={() => toggleTextStroke(node.id)}
          type="button"
        >
          Outline {node.strokeEnabled ? "on" : "off"}
        </button>
        <button
          className="min-h-11 rounded-xl bg-[#d6a67f] px-3 text-[10px] font-black uppercase tracking-[.1em] text-[#181715] transition hover:brightness-110"
          onClick={() => {
            inputRef.current?.blur();
            onDone?.();
          }}
          type="button"
        >
          Done
        </button>
      </div>
      <p className="text-[9px] leading-relaxed text-white/35">Changes update live. Double-click or double-tap text on the canvas to jump back here.</p>
    </section>
  );
}
