"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { ensureGuestUser } from "@/lib/game/guest";
import { backendLabel } from "@/lib/game/service";
import { getThemeManifest, getThemes, saveTheme } from "@/lib/game/material-bank";
import type { Theme } from "@/lib/game/types";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function ThemesAdminClient() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [editing, setEditing] = useState<Theme | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [culturalContext, setCulturalContext] = useState("");
  const [status, setStatus] = useState("draft");
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, { sections: number; assets: number; blocked: number }>>({});

  async function refresh() {
    const nextThemes = await getThemes();
    setThemes(nextThemes);
    const entries = await Promise.all(nextThemes.map(async (theme) => {
      const manifest = await getThemeManifest(theme.id);
      const sections = manifest?.sections.length ?? 0;
      const assets = manifest?.sections.reduce((sum, section) => sum + section.assets.length, 0) ?? 0;
      const blocked = manifest?.sections.reduce(
        (sum, section) => sum + section.assets.filter((entry) => entry.asset?.safetyStatus === "blocked" || entry.asset?.licenseStatus === "blocked").length,
        0,
      ) ?? 0;
      return [theme.id, { sections, assets, blocked }] as const;
    }));
    setStats(Object.fromEntries(entries));
  }

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load themes."));
  }, []);

  function edit(theme: Theme) {
    setEditing(theme);
    setTitle(theme.title);
    setSlug(theme.slug);
    setDescription(theme.description ?? "");
    setCulturalContext(theme.culturalContext ?? "");
    setStatus(theme.status);
  }

  function resetForm() {
    setEditing(null);
    setTitle("");
    setSlug("");
    setDescription("");
    setCulturalContext("");
    setStatus("draft");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      if (status === "published" && editing?.id) {
        const manifest = await getThemeManifest(editing.id);
        const blocked = manifest?.sections.some((section) =>
          section.assets.some((entry) => entry.asset?.safetyStatus === "blocked" || entry.asset?.licenseStatus === "blocked"),
        );
        if (blocked) throw new Error("Cannot publish a theme that contains blocked assets.");
      }
      await saveTheme({
        id: editing?.id,
        createdAt: editing?.createdAt,
        title,
        slug: slug || slugify(title),
        description,
        culturalContext,
        status,
        promptBank: editing?.promptBank ?? [],
        mutationRules: editing?.mutationRules ?? [],
      });
      resetForm();
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Theme save failed.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Admin Theme Control</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Themes</h1>
          <p className="mt-2 text-sm text-muted">Themes divide the material bank into playable sections.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        <Panel label={editing ? "Edit Theme" : "Create Theme"}>
          <form className="space-y-3" onSubmit={submit}>
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => {
              setTitle(event.target.value);
              if (!editing) setSlug(slugify(event.target.value));
            }} placeholder="Title" required value={title} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setSlug(event.target.value)} placeholder="slug" required value={slug} />
            <textarea className="machine-input min-h-24 text-xs" onChange={(event) => setDescription(event.target.value)} placeholder="Description" value={description} />
            <textarea className="machine-input min-h-24 text-xs" onChange={(event) => setCulturalContext(event.target.value)} placeholder="Cultural context" value={culturalContext} />
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setStatus(event.target.value)} value={status}>
              <option value="draft">draft</option>
              <option value="review">review</option>
              <option value="ready_for_battles">ready_for_battles</option>
              <option value="published">published</option>
              <option value="archived">archived</option>
            </select>
            <div className="flex gap-2">
              <ArcadeButton className="flex-1 px-3 py-2" type="submit">{editing ? "Save Theme" : "Create Theme"}</ArcadeButton>
              {editing ? <ArcadeButton className="px-3 py-2" onClick={resetForm} type="button" variant="quiet">Cancel</ArcadeButton> : null}
            </div>
          </form>
        </Panel>
        <Panel label="Theme Registry">
          <div className="grid gap-3 md:grid-cols-2">
            {themes.map((theme) => (
              <article className="border border-blood/35 bg-theater p-4" key={theme.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-[0.13em] text-bone">{theme.title}</h2>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.13em] text-muted">/{theme.slug} {"//"} {theme.status}</p>
                    <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted">
                      {stats[theme.id]?.sections ?? 0} sections {"//"} {stats[theme.id]?.assets ?? 0} assets
                    </p>
                  </div>
                  <button className="text-[10px] uppercase tracking-[0.13em] text-alert" onClick={() => edit(theme)} type="button">Edit</button>
                </div>
                <p className="mt-3 min-h-10 text-xs text-muted">{theme.description}</p>
                {stats[theme.id]?.blocked ? (
                  <p className="mt-3 border border-alert/45 bg-alert/10 p-2 text-[10px] uppercase tracking-[0.12em] text-alert">
                    Publishing blocked // {stats[theme.id].blocked} blocked asset(s)
                  </p>
                ) : null}
                <Link className="mt-4 inline-block border border-alert/45 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-alert hover:bg-alert hover:text-theater" href={`/admin/themes/${theme.id}/builder`}>
                  Open Builder
                </Link>
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
