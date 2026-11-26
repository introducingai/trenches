"use client";

import { useEffect, useState } from "react";

type Theme = "dark" | "light";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem("meme-surgery-theme", theme);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const active = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    setTheme(active);
  }, []);

  const nextTheme: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "light"}
      className="fixed bottom-4 left-4 z-[80] inline-flex min-h-11 items-center gap-2 rounded-full border border-bone/15 bg-panel/95 px-3 py-2 text-[10px] font-black uppercase tracking-[.1em] text-bone shadow-[0_12px_35px_rgb(9_11_18/.2)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-alert focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alert"
      onClick={() => {
        applyTheme(nextTheme);
        setTheme(nextTheme);
      }}
      title={`Switch to ${nextTheme} mode`}
      type="button"
    >
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-monitor text-base text-ink">
        {theme === "dark" ? "☀" : "☾"}
      </span>
      <span className="hidden sm:inline">{nextTheme} mode</span>
    </button>
  );
}
