"use client";

import { useState, type DragEvent } from "react";
import { useEditorStore } from "@/components/game/editor/editor-store";

export function LayerMiniList({ focusMode }: { focusMode: boolean }) {
  const nodes = useEditorStore((state) => state.nodes);
  const selectedId = useEditorStore((state) => state.selectedId);
  const lower = useEditorStore((state) => state.lower);
  const moveLayer = useEditorStore((state) => state.moveLayer);
  const raise = useEditorStore((state) => state.raise);
  const select = useEditorStore((state) => state.select);
  const [open, setOpen] = useState(focusMode);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const expanded = focusMode || open;

  function dropOn(event: DragEvent<HTMLButtonElement>, targetIndex: number) {
    event.preventDefault();
    const id = draggedId ?? event.dataTransfer.getData("text/layer-id");
    if (id) moveLayer(id, targetIndex);
    setDraggedId(null);
  }

  function isLockedBackground(node: (typeof nodes)[number]) {
    return node.type === "asset" && node.category === "backgrounds";
  }

  return (
    <section className="rounded-3xl border border-blood/25 bg-theater/65">
      <button
        className="flex w-full items-center justify-between px-4 py-3 text-left text-[10px] font-bold uppercase tracking-[0.18em] text-muted hover:text-bone"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        Layers
        <span>{expanded ? "Hide" : `${nodes.length}`}</span>
      </button>
      {expanded ? (
        <div className="space-y-2 border-t border-blood/25 p-3">
          {nodes.length ? nodes.map((node, index) => {
            const locked = isLockedBackground(node);
            return (
            <button
              className={`grid w-full grid-cols-[1fr_auto_auto] items-center gap-2 rounded-xl border px-3 py-2 text-left text-[10px] uppercase tracking-[0.1em] transition ${
                selectedId === node.id ? "border-alert bg-alert/10 text-bone" : "border-blood/30 bg-black/15 text-muted hover:border-alert hover:text-bone"
              }`}
              draggable={!locked}
              key={node.id}
              onClick={() => {
                if (!locked) select(node.id);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragStart={(event) => {
                if (locked) return;
                setDraggedId(node.id);
                event.dataTransfer.setData("text/layer-id", node.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDrop={(event) => dropOn(event, index)}
              type="button"
            >
              <span className="truncate">{index + 1}. {node.type === "text" ? node.text : node.name}</span>
              {locked ? (
                <span className="col-span-2 rounded border border-blood/30 px-2 py-1 text-center">Locked</span>
              ) : (
                <>
                  <span
                    className="rounded border border-blood/30 px-2 py-1 hover:border-alert"
                    onClick={(event) => {
                      event.stopPropagation();
                      raise(node.id);
                    }}
                  >
                    Up
                  </span>
                  <span
                    className="rounded border border-blood/30 px-2 py-1 hover:border-alert"
                    onClick={(event) => {
                      event.stopPropagation();
                      lower(node.id);
                    }}
                  >
                    Down
                  </span>
                </>
              )}
            </button>
          );
          }) : (
            <p className="rounded-xl border border-dashed border-blood/30 p-3 text-center text-[10px] uppercase tracking-[0.14em] text-muted">
              No layers yet.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
