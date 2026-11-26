"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { saveGiphyResultAsDatasetReference } from "@/lib/game/meme-dataset";

type GiphyResult = {
  id: string;
  title: string;
  giphyUrl: string;
  previewImageUrl: string;
  width: number | null;
  height: number | null;
};

export function GiphyDatasetClient() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GiphyResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function search(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/meme-dataset/giphy/search?q=${encodeURIComponent(query)}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "GIPHY search failed.");
      setResults(payload.results ?? []);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "GIPHY search failed.");
    } finally {
      setBusy(false);
    }
  }

  async function save(result: GiphyResult) {
    setBusy(true);
    try {
      await saveGiphyResultAsDatasetReference({
        title: result.title,
        giphyUrl: result.giphyUrl,
        previewImageUrl: result.previewImageUrl,
        query,
      });
      setMessage("Saved as reference_only. Review rights before playable import.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Official API Search</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">GIPHY Dataset Intake</h1>
          <p className="mt-2 text-sm text-muted">Results are saved as reference-only until an admin confirms rights and safety.</p>
        </div>
        <Link className="border border-blood/45 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-muted hover:border-alert hover:text-bone" href="/admin/meme-dataset">Back to Dataset</Link>
      </header>
      <Panel label="Search GIPHY">
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={search}>
          <input className="machine-input px-3 py-3 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search GIPHY..." required value={query} />
          <ArcadeButton disabled={busy} type="submit">{busy ? "Searching..." : "Search"}</ArcadeButton>
        </form>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-muted">Powered by GIPHY</p>
        <p className="mt-2 border border-gold/40 bg-gold/10 p-3 text-xs uppercase tracking-[0.12em] text-gold">
          Do not automatically add GIPHY results to public playable assets. Confirm you have rights to use this asset in public battles before importing to Material Bank.
        </p>
      </Panel>
      {message ? <p className="my-4 border border-monitor/45 bg-monitor/10 p-3 text-sm text-monitor">{message}</p> : null}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {results.map((result) => (
          <article className="rounded-2xl border border-blood/35 bg-theater p-3" key={result.id}>
            <img alt={result.title} className="h-44 w-full rounded-xl bg-black/30 object-contain" src={result.previewImageUrl} />
            <p className="mt-3 min-h-10 text-xs font-bold uppercase tracking-[0.12em] text-bone">{result.title}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">Powered by GIPHY</p>
            <div className="mt-3 flex gap-2">
              <ArcadeButton className="flex-1 px-3 py-2" disabled={busy} onClick={() => save(result)} type="button" variant="secondary">Save Ref</ArcadeButton>
              <a className="pixel-edge inline-flex items-center border border-blood/50 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-muted hover:border-alert hover:text-bone" href={result.giphyUrl} rel="noreferrer" target="_blank">Open</a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
