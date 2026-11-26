"use client";

import { PublicAssetDock } from "@/components/game/public/PublicAssetDock";
import type { DeepFryLevel } from "@/lib/game/deep-fry";
import type { Kit } from "@/lib/game/types";

export function DynamicAssetDock({ brushTools, compact = false, collapsed = false, deepFryLevel, kit, onDeepFryLevel }: {
  brushTools?: {
    color: string;
    drawMode: boolean;
    onColor: (color: string) => void;
    onDrawMode: (active: boolean) => void;
    onSize: (size: number) => void;
    onUndo: () => void;
    size: number;
  };
  compact?: boolean;
  collapsed?: boolean;
  deepFryLevel: DeepFryLevel;
  kit: Kit;
  onDeepFryLevel: (level: DeepFryLevel) => void;
}) {
  if (collapsed) {
    return (
      <aside className="rounded-3xl border border-blood/30 bg-theater/75 p-4 text-center text-xs uppercase tracking-[0.16em] text-muted">
        Organ Bank collapsed for focus mode.
      </aside>
    );
  }
  return <PublicAssetDock brushTools={brushTools} compact={compact} deepFryLevel={deepFryLevel} kit={kit} onDeepFryLevel={onDeepFryLevel} />;
}
