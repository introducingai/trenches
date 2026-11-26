"use client";

import { useEffect, useState } from "react";
import { useEditorStore } from "@/components/game/editor/editor-store";
import { TextLayerEditor } from "@/components/game/editor/text-layer-editor";

export function InlineLayerToolbar() {
  const nodes = useEditorStore((state) => state.nodes);
  const selectedId = useEditorStore((state) => state.selectedId);
  const duplicate = useEditorStore((state) => state.duplicate);
  const flipHorizontal = useEditorStore((state) => state.flipHorizontal);
  const flipVertical = useEditorStore((state) => state.flipVertical);
  const grayscale = useEditorStore((state) => state.toggleGrayscale);
  const invert = useEditorStore((state) => state.toggleInvert);
  const lower = useEditorStore((state) => state.lower);
  const opacity = useEditorStore((state) => state.setOpacity);
  const raise = useEditorStore((state) => state.raise);
  const remove = useEditorStore((state) => state.remove);
  const rotate = useEditorStore((state) => state.rotate);
  const select = useEditorStore((state) => state.select);
  const selected = nodes.find((node) => node.id === selectedId);
  const [textOpen, setTextOpen] = useState(false);

  useEffect(() => setTextOpen(false), [selectedId]);

  if (!selected) return null;

  return (
    <aside className="mt-2 overflow-hidden rounded-[16px] border border-white/15 bg-[#23221f]">
      <div className="grid grid-cols-5 text-[8px] font-bold uppercase tracking-[.04em] sm:text-[10px] sm:tracking-[.08em]">
        <button className="editor-action" onClick={() => duplicate(selected.id)} type="button">▣ Duplicate</button>
        <button className="editor-action" onClick={() => lower(selected.id)} type="button">← Back</button>
        <button className="editor-action" onClick={() => raise(selected.id)} type="button">Forward →</button>
        {selected.type === "text"
          ? <button className="editor-action text-[#eab183]" onClick={() => setTextOpen((current) => !current)} type="button">T Edit</button>
          : <button className="editor-action" onClick={() => flipHorizontal(selected.id)} type="button">◧ Flip</button>}
        <button className="editor-action text-[#e1c5a5]" onClick={() => remove(selected.id)} type="button">⌫ Delete</button>
      </div>
      {textOpen && selected.type === "text" ? (
        <div className="border-t border-white/10 p-2">
          <TextLayerEditor node={selected} onDone={() => { setTextOpen(false); select(null); }} />
        </div>
      ) : null}
      <details className="border-t border-white/10">
        <summary className="cursor-pointer px-3 py-2 text-center text-[9px] font-bold uppercase tracking-[.12em] text-white/35">More tools</summary>
        <div className="flex gap-2 overflow-x-auto p-2 pt-0">
          <button className="editor-action min-w-20 rounded-lg border border-white/10 px-2 py-2" onClick={() => flipVertical(selected.id)} type="button">Flip V</button>
          <button className="editor-action min-w-20 rounded-lg border border-white/10 px-2 py-2" onClick={() => rotate(selected.id, -15)} type="button">-15°</button>
          <button className="editor-action min-w-20 rounded-lg border border-white/10 px-2 py-2" onClick={() => rotate(selected.id, 15)} type="button">+15°</button>
          <button className={`editor-action min-w-20 rounded-lg border border-white/10 px-2 py-2 ${selected.inverted ? "text-[#eab183]" : ""}`} onClick={() => invert(selected.id)} type="button">Invert</button>
          <button className={`editor-action min-w-20 rounded-lg border border-white/10 px-2 py-2 ${selected.grayscale ? "text-[#eab183]" : ""}`} onClick={() => grayscale(selected.id)} type="button">Gray</button>
          <label className="flex min-w-36 items-center gap-2 rounded-lg border border-white/10 px-2 text-[9px] uppercase text-white/45">
            Opacity
            <input className="w-20 accent-[#cb9973]" max={1} min={0.1} onChange={(event) => opacity(selected.id, Number(event.currentTarget.value))} step={0.05} type="range" value={selected.opacity ?? 1} />
          </label>
        </div>
      </details>
    </aside>
  );
}
