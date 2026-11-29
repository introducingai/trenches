import type { CanvasScene } from "@/lib/game/types";

self.onmessage = async ({ data }: MessageEvent<CanvasScene>) => {
  try {
    const path = new URL("/print-styles/scene.mjs", self.location.origin).href;
    const { renderScenePng } = await import(/* @vite-ignore */ path);
    const bytes: Uint8Array = await renderScenePng(data);
    self.postMessage({ bytes }, { transfer: [bytes.buffer] });
  } catch (cause) {
    self.postMessage({ error: cause instanceof Error ? cause.message : "Print proof failed." });
  }
};
