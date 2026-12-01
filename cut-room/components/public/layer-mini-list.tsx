"use client";
import { useState, type DragEvent } from "react";
import { useEditorStore } from "@/components/game/editor/editor-store";

export function LayerMiniList({ focusMode }: { focusMode: boolean }) {
  const nodes = useEditorStore((s) => s.nodes);
  const selectedId = useEditorStore((s) => s.selectedId);
  const moveLayer = useEditorStore((s) => s.moveLayer);
  const select = useEditorStore((s) => s.select);
  const [open, setOpen] = useState(true);
  const locked = (node: (typeof nodes)[number]) => node.type === "asset" && node.category === "backgrounds";
  function move(id: string, index: number) {
    const source = nodes.find((node) => node.id === id);
    if (!source || locked(source) || !nodes[index] || locked(nodes[index])) return;
    moveLayer(id, index);
  }
  function drop(event: DragEvent<HTMLElement>, index: number) {
    event.preventDefault();
    move(event.dataTransfer.getData("text/layer-id"), index);
  }
  return <section className="rounded-xl border border-white/15 bg-[#23221f]">
    <button aria-expanded={open} className="flex min-h-11 w-full items-center justify-between px-4 text-sm font-semibold text-bone" onClick={() => setOpen(!open)} type="button">Layers <span>{open ? "Hide" : nodes.length}</span></button>
    {open ? <div className={`space-y-1 overflow-y-auto border-t border-white/10 p-2 ${focusMode ? "max-h-64" : "max-h-48"}`}>
      {nodes.length ? nodes.map((_, reverseIndex) => {
        const index = nodes.length - reverseIndex - 1;
        const node = nodes[index];
        const name = node.type === "text" ? node.text : node.name;
        return <div key={node.id} onDragOver={(event) => { if (!locked(node)) event.preventDefault(); }} onDrop={(event) => drop(event, index)} className={`flex items-center gap-1 rounded-lg border ${selectedId === node.id ? "border-[#eab183] bg-white/10" : "border-white/10"}`}>
          <button aria-label={`Select ${name}`} aria-pressed={selectedId === node.id} disabled={locked(node)} draggable={!locked(node)} onDragStart={(event) => {event.dataTransfer.setData("text/layer-id", node.id); event.dataTransfer.effectAllowed = "move";}} onClick={() => select(node.id)} type="button" className="min-h-11 min-w-0 flex-1 truncate px-3 text-left text-xs text-bone">{name}</button>
          {locked(node) ? <span className="px-3 text-xs text-muted">Background</span> : <>
            <button aria-label={`Move ${name} forward`} disabled={index === nodes.length - 1} onClick={() => move(node.id,index+1)} type="button" className="min-h-11 min-w-11 text-bone disabled:opacity-30">↑</button>
            <button aria-label={`Move ${name} backward`} disabled={index === 0 || locked(nodes[index-1])} onClick={() => move(node.id,index-1)} type="button" className="min-h-11 min-w-11 text-bone disabled:opacity-30">↓</button>
          </>}
        </div>;
      }) : <p className="p-3 text-sm text-muted">No layers yet. Add material or text to begin.</p>}
    </div> : null}
  </section>;
}
