"use client";

import { forwardRef } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { CanvasEditor, type CanvasEditorHandle } from "@/components/game/editor/canvas-editor-dynamic";
import { useEditorStore } from "@/components/game/editor/editor-store";
import type { CanvasScene, Kit } from "@/lib/game/types";
import type { DeepFryLevel } from "@/lib/game/deep-fry";
import { LayerMiniList } from "./layer-mini-list";
import { InlineLayerToolbar } from "./floating-layer-toolbar";

export const SurgeryCanvas = forwardRef<CanvasEditorHandle, {
  brushColor: string;
  brushSize: number;
  drawMode: boolean;
  deepFryLevel: DeepFryLevel;
  focusMode: boolean;
  initialScene: CanvasScene | null;
  kit: Kit;
  onStrokeCountChange: (count: number) => void;
  sceneKey: string;
}>(function SurgeryCanvas(
  { brushColor, brushSize, deepFryLevel, drawMode, focusMode, initialScene, kit, onStrokeCountChange, sceneKey },
  ref,
) {
  const nodes = useEditorStore((state) => state.nodes);
  const background = useEditorStore((state) => state.background);
  const selectedId = useEditorStore((state) => state.selectedId);
  const center = useEditorStore((state) => state.center);
  const reset = useEditorStore((state) => state.reset);
  const randomSurgery = useEditorStore((state) => state.randomSurgery);
  const mutateAgain = useEditorStore((state) => state.mutateAgain);

  function clearTable() {
    if ((!nodes.length && background === "#ffffff") || window.confirm("Clear this surgery table?")) reset();
  }

  return (
    <section className="site-shell relative min-w-0 max-w-full overflow-hidden rounded-[26px] border border-white/10 bg-[#27251f] p-2 shadow-[0_24px_70px_rgba(0,0,0,0.28)] sm:p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.14em] text-bone">Make your meme</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-muted">
            {nodes.length ? `${nodes.length} layers` : "Choose an image below to start"}
          </p>
        </div>
        <details className="relative">
          <summary className="pixel-edge cursor-pointer list-none border border-blood/50 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted hover:border-alert hover:text-bone">
            Table Menu
          </summary>
          <div className="absolute right-0 z-20 mt-2 grid w-52 gap-2 rounded-2xl border border-blood/35 bg-theater p-3 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
            <ArcadeButton className="px-3 py-2" onClick={() => randomSurgery(kit)} type="button" variant="secondary">
              Random Surgery
            </ArcadeButton>
            <ArcadeButton className="px-3 py-2" disabled={!nodes.length} onClick={() => mutateAgain(kit)} type="button" variant="secondary">
              Mutate Again
            </ArcadeButton>
            <ArcadeButton className="px-3 py-2" disabled={!selectedId} onClick={() => selectedId && center(selectedId)} type="button" variant="quiet">
              Center
            </ArcadeButton>
            <ArcadeButton className="px-3 py-2" disabled={!nodes.length && background === "#ffffff"} onClick={clearTable} type="button" variant="quiet">
              Clear
            </ArcadeButton>
          </div>
        </details>
      </div>
      <div className={focusMode ? "mx-auto min-w-0 max-w-[min(92vh,1180px)]" : "mx-auto min-w-0 max-w-[1120px]"}>
        <CanvasEditor brushColor={brushColor} brushSize={brushSize} deepFryLevel={deepFryLevel} drawMode={drawMode} exportLabel="Export" initialScene={initialScene} key={`${sceneKey}:${initialScene ? "restored" : "blank"}`} kit={kit} onStrokeCountChange={onStrokeCountChange} publicMode ref={ref} resetLabel="Clear" />
      </div>
      <InlineLayerToolbar />
      <div className="mt-3">
        <LayerMiniList focusMode={focusMode} />
      </div>
    </section>
  );
});
