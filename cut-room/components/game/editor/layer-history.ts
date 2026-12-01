"use client";
import { useEffect, useRef, useState } from "react";
import { useEditorStore } from "./editor-store";

type Store = ReturnType<typeof useEditorStore.getState>;
type Snapshot = Pick<Store, "nodes" | "background" | "style" | "selectedId">;
const snapshot = (s: Store): Snapshot => ({ nodes: s.nodes, background: s.background, style: s.style, selectedId: s.selectedId });
const LIMIT = 60;

export function useLayerHistory() {
  const past = useRef<Snapshot[]>([]);
  const future = useRef<Snapshot[]>([]);
  const replaying = useRef(false);
  const [counts, setCounts] = useState({ past: 0, future: 0 });
  function updateCounts() { setCounts({ past: past.current.length, future: future.current.length }); }
  useEffect(() => useEditorStore.subscribe((next, previous) => {
    if (replaying.current || (next.nodes === previous.nodes && next.background === previous.background && next.style === previous.style)) return;
    past.current = [...past.current.slice(-(LIMIT - 1)), snapshot(previous)];
    future.current = [];
    setCounts({ past: past.current.length, future: 0 });
  }), []);
  function step(direction: "undo" | "redo") {
    const from = direction === "undo" ? past.current : future.current;
    const to = direction === "undo" ? future.current : past.current;
    const next = from.pop();
    if (!next) return;
    to.push(snapshot(useEditorStore.getState()));
    replaying.current = true;
    try { useEditorStore.setState(next); } finally { replaying.current = false; updateCounts(); }
  }
  return { canUndo: counts.past > 0, canRedo: counts.future > 0, undo: () => step("undo"), redo: () => step("redo") };
}
