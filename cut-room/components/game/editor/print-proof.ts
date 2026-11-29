import type { CanvasScene } from "@/lib/game/types";

export function hasPrintStyle(scene: CanvasScene) {
  return Boolean(scene.style || scene.nodes.some((node) => node.style));
}

// Preview, autosave and submission can share the same immutable snapshot.
let latest: { key: string; proof: Promise<string> } | undefined;
export function printProof(scene: CanvasScene): Promise<string> {
  const key = JSON.stringify(scene);
  if (latest?.key === key) return latest.proof;
  const proof = new Promise<string>((resolve, reject) => {
    const worker = new Worker(new URL("./print-proof.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "Could not load the print press."));
    };
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) {
        reject(new Error(data.error));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the print proof."));
      reader.readAsDataURL(new Blob([data.bytes], { type: "image/png" }));
    };
    worker.postMessage(scene);
  });
  latest = { key, proof };
  void proof.catch(() => {
    if (latest?.proof === proof) latest = undefined;
  });
  return proof;
}
