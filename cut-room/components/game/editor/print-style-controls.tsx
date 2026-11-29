"use client";

import { useState } from "react";
import { styleDefinitions, styleIds } from "../../../public/print-styles/recipe.mjs";
import type { PrintStyle, PrintStyleId } from "@/lib/game/types";
import { useEditorStore } from "./editor-store";

type Definition = {
  name: string;
  integers?: Record<string, number[]>;
  enums?: Record<string, string[]>;
  text?: unknown;
};
const definitions: Record<string, Definition> = styleDefinitions;
const field = "rounded border border-white/25 bg-[#282721] px-2 py-1 text-bone";
const label = "flex flex-col gap-1 text-xs text-muted";

export function PrintStyleControls({ styled, proof, setProof }: {
  styled: boolean;
  proof: boolean;
  setProof: (value: boolean) => void;
}) {
  const [target, setTarget] = useState<"sheet" | "layer">("sheet");
  const sheet = useEditorStore((state) => state.style);
  const selected = useEditorStore((state) => state.nodes.find((node) => node.id === state.selectedId));
  const update = useEditorStore((state) => state.update);
  const setSheet = useEditorStore((state) => state.setSheetStyle);
  const scope = selected ? target : "sheet";
  const style = scope === "layer" ? selected?.style : sheet;
  const definition = style && definitions[style.id];
  function change(next?: PrintStyle) {
    if (scope === "layer" && selected) update(selected.id, { style: next });
    else setSheet(next);
    if (next) setProof(true);
  }
  function changeId(id: string) {
    if (!id) return change(undefined);
    change({ id: id as PrintStyleId, version: 1, seed: style?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0], params: {} });
  }
  function param(key: string, value: number | string) {
    if (style) change({ ...style, params: { ...style.params, [key]: value } });
  }
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-white/15 bg-[#282721] px-3 py-2 text-bone">
      <label className={label}>Apply style to
        <select aria-label="Apply style to" className={field} value={scope} onChange={(event) => setTarget(event.target.value as typeof target)}>
          <option value="sheet">Whole sheet</option>
          <option value="layer" disabled={!selected}>Selected layer</option>
        </select>
      </label>
      <label className={label}>Print style
        <select aria-label="Print style" className={field} value={style?.id ?? ""} onChange={(event) => changeId(event.target.value)}>
          <option value="">Original</option>
          {styleIds.map((id: string) => <option key={id} value={id}>{definitions[id].name}</option>)}
        </select>
      </label>
      {style && definition && <>
        {Object.entries(definition.integers ?? {}).map(([key, [initial, min, max]]) => (
          <label className={label} key={key}>{key}
            <select className={field} value={style.params[key] ?? initial} onChange={(event) => param(key, Number(event.target.value))}>
              {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        ))}
        {Object.entries(definition.enums ?? {}).map(([key, values]) => (
          <label className={label} key={key}>{key}
            <select className={field} value={style.params[key] ?? values[0]} onChange={(event) => param(key, event.target.value)}>
              {values.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        ))}
        {definition.text ? <label className={label}>Slogan
          <input className={field} maxLength={160} placeholder="Use scene lettering" value={style.params.text ?? ""} onChange={(event) => param("text", event.target.value)} />
        </label> : null}
        <label className={label}>Seed
          <input type="number" aria-label="Print seed" className={field + " w-32"} min={0} max={4294967295} value={style.seed} onChange={(event) => {
            const seed = event.target.valueAsNumber;
            if (Number.isInteger(seed) && seed >= 0 && seed <= 4294967295) change({ ...style, seed });
          }} />
        </label>
        <button type="button" className={field} onClick={() => change({ ...style, seed: crypto.getRandomValues(new Uint32Array(1))[0] })}>New seed</button>
      </>}
      {styled && <button type="button" className={field} onClick={() => setProof(!proof)}>{proof ? "Edit layout" : "Show print proof"}</button>}
    </div>
  );
}
