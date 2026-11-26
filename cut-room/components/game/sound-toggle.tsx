"use client";

import { useEffect, useState } from "react";

const KEY = "meme-surgery:sound-enabled";

export function SoundToggle() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(window.localStorage.getItem(KEY) === "true");
  }, []);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    window.localStorage.setItem(KEY, String(next));
  }

  return (
    <button
      aria-label={`${enabled ? "Mute" : "Enable"} sound effects placeholder`}
      className={`border px-3 py-2 text-[10px] uppercase tracking-[0.18em] transition ${
        enabled ? "border-monitor/50 text-monitor" : "border-blood/40 text-muted hover:text-bone"
      }`}
      onClick={toggle}
      title="Sound effects coming soon"
      type="button"
    >
      SFX {enabled ? "Armed" : "Muted"}
    </button>
  );
}
