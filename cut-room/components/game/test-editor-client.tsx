"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/ui/panel";
import { LOCAL_DEMO_KITS } from "@/lib/game/demo";
import { CanvasEditor } from "./editor/canvas-editor-dynamic";
import { LayerControls } from "./editor/layer-controls";
import { OrganBank } from "./editor/organ-bank";
import { useEditorStore } from "./editor/editor-store";

export function TestEditorClient() {
  const reset = useEditorStore((state) => state.reset);
  const [kitId, setKitId] = useState(LOCAL_DEMO_KITS[0].id);
  const kit = LOCAL_DEMO_KITS.find((candidate) => candidate.id === kitId) ?? LOCAL_DEMO_KITS[0];

  useEffect(() => {
    reset();
  }, [kit.id, reset]);

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/30 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Rapid Kit Testing</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Editor Calibration Lab</h1>
          <p className="mt-3 text-sm text-muted">{kit.name} loaded directly. No lobby, clock, or ballot required.</p>
        </div>
        <p className="border border-monitor/40 bg-monitor/10 px-4 py-3 text-xs uppercase tracking-[0.17em] text-monitor">
          Sandbox Armed
        </p>
      </div>
      <div className="mb-5 grid gap-4 md:grid-cols-[1fr_1fr_1fr]">
        <Panel label="Material Bank">
          <label className="machine-label mb-2 block">Test Kit</label>
          <select
            aria-label="Select editor test kit"
            className="machine-input px-2 py-2 text-xs"
            onChange={(event) => setKitId(event.target.value)}
            value={kit.id}
          >
            {LOCAL_DEMO_KITS.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>{candidate.name}</option>
            ))}
          </select>
          <p className="mt-3 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted">{kit.publicationStatus}</p>
        </Panel>
        <Panel label="Test Directive">
          <p className="text-sm text-bone">{kit.prompts[0]}</p>
        </Panel>
        <Panel label="Verification Checklist">
          <p className="text-xs uppercase leading-relaxed tracking-[0.13em] text-muted">
            Add / drag / resize / rotate / flip / filter / duplicate / delete / export preview
          </p>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(540px,1fr)_360px]">
        <div className="space-y-4">
          <CanvasEditor kit={kit} />
          <LayerControls />
        </div>
        <OrganBank kit={kit} />
      </div>
    </div>
  );
}
