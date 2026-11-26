export type EditorShortcutEvent = {
  ctrlKey?: boolean;
  key: string;
  metaKey?: boolean;
  shiftKey?: boolean;
};

export type EditorShortcutAction =
  | { type: "delete" }
  | { type: "duplicate" }
  | { type: "deselect" }
  | { type: "nudge"; x: number; y: number }
  | null;

export function editorShortcutAction(event: EditorShortcutEvent, selectedId: string | null): EditorShortcutAction {
  if (event.key === "Escape") return { type: "deselect" };
  if (!selectedId) return null;
  if (event.key === "Delete" || event.key === "Backspace") return { type: "delete" };
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") return { type: "duplicate" };
  if (!event.key.startsWith("Arrow")) return null;
  const step = event.shiftKey ? 10 : 1;
  const direction = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  }[event.key];
  return direction ? { type: "nudge", x: direction[0], y: direction[1] } : null;
}
