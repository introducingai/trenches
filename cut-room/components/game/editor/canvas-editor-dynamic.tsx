"use client";

import dynamic from "next/dynamic";
import type { CanvasEditorHandle, CanvasEditorProps } from "./canvas-editor";

export type { CanvasEditorHandle, CanvasEditorProps };

export const CanvasEditor = dynamic(
  () => import("./canvas-editor").then((module) => module.CanvasEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex aspect-square items-center justify-center border border-blood/50 bg-theater text-xs uppercase tracking-[0.22em] text-muted">
        Calibrating canvas...
      </div>
    ),
  },
) as React.ForwardRefExoticComponent<CanvasEditorProps & React.RefAttributes<CanvasEditorHandle>>;
