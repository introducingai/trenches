"use client";

import { forwardRef } from "react";
import { CanvasEditor, type CanvasEditorHandle } from "@/components/game/editor/canvas-editor-dynamic";
import { LayerControls } from "@/components/game/editor/layer-controls";
import type { Kit } from "@/lib/game/types";

export const PublicCanvasStage = forwardRef<CanvasEditorHandle, { kit: Kit }>(function PublicCanvasStage({ kit }, ref) {
  return (
    <div className="space-y-3">
      <CanvasEditor exportLabel="Export" kit={kit} ref={ref} resetLabel="Clear" />
      <details className="rounded-2xl border border-blood/25 bg-theater/60 p-3">
        <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.18em] text-muted">Edit selected layer</summary>
        <div className="mt-3">
          <LayerControls />
        </div>
      </details>
    </div>
  );
});
