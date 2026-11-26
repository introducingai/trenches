"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import {
  createMaterialAssetFromDatasetItem,
  datasetItemCanBecomeMaterial,
  getMemeDatasetExamples,
  getMemeDatasetItem,
  saveMemeDatasetExample,
  updateMemeDatasetItem,
  uploadDatasetReferenceImage,
} from "@/lib/game/meme-dataset";
import { backendLabel } from "@/lib/game/service";
import {
  ASSET_LICENSE_STATUSES,
  ASSET_SAFETY_STATUSES,
  MEME_ASSET_STATUSES,
  MEME_RELEVANCE_STATUSES,
  type AssetLicenseStatus,
  type AssetSafetyStatus,
  type MemeAssetStatus,
  type MemeDatasetExample,
  type MemeDatasetItem,
  type MemeRelevanceStatus,
} from "@/lib/game/types";

function list(value: string) {
  return value.split(",").map((entry) => entry.trim()).filter(Boolean);
}

function blocked(item: MemeDatasetItem) {
  return item.assetStatus === "blocked" || item.licenseStatus === "blocked" || item.safetyStatus === "blocked";
}

export function MemeDatasetDetailClient({ itemId }: { itemId: string }) {
  const [item, setItem] = useState<MemeDatasetItem | null>(null);
  const [examples, setExamples] = useState<MemeDatasetExample[]>([]);
  const [exampleImageUrl, setExampleImageUrl] = useState("");
  const [exampleSourceUrl, setExampleSourceUrl] = useState("");
  const [exampleCaption, setExampleCaption] = useState("");
  const [exampleNotes, setExampleNotes] = useState("");
  const [confirmedRights, setConfirmedRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const next = await getMemeDatasetItem(itemId);
    setItem(next);
    if (next) setExamples(await getMemeDatasetExamples(next.id));
  }, [itemId]);

  useEffect(() => {
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load dataset item."));
  }, [refresh]);

  async function patch(update: Partial<MemeDatasetItem>) {
    if (!item) return;
    const saved = await updateMemeDatasetItem(item.id, update);
    setItem(saved);
  }

  async function uploadReference(event: ChangeEvent<HTMLInputElement>) {
    if (!item) return;
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      setItem(await uploadDatasetReferenceImage(item.id, file));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reference upload failed.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function addExample(event: FormEvent) {
    event.preventDefault();
    if (!item) return;
    setBusy(true);
    setError(null);
    try {
      await saveMemeDatasetExample({
        memeDatasetItemId: item.id,
        imageUrl: exampleImageUrl || null,
        sourceUrl: exampleSourceUrl || null,
        captionText: exampleCaption || null,
        notes: exampleNotes || null,
      });
      setExampleImageUrl("");
      setExampleSourceUrl("");
      setExampleCaption("");
      setExampleNotes("");
      setExamples(await getMemeDatasetExamples(item.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Example save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createMaterial() {
    if (!item) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await createMaterialAssetFromDatasetItem(item, { confirmedRights });
      setMessage("Material Asset created. Review it in Material Bank before playable use.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Material import failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Panel label="Loading">Loading dataset item...</Panel>
      </div>
    );
  }

  const canConvert = datasetItemCanBecomeMaterial(item, confirmedRights);
  const needsWarning = item.licenseStatus === "review_required" || item.licenseStatus === "archive_only" || item.assetStatus === "needs_license";

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Reference Dossier</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">{item.title}</h1>
          <p className="mt-2 text-sm text-muted">Edit cultural notes, add examples, and convert only after rights are confirmed.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      {message ? <p className="mb-4 border border-monitor/45 bg-monitor/10 p-3 text-sm text-monitor">{message}</p> : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_430px]">
        <Panel label="Edit Item">
          <div className="grid gap-3 md:grid-cols-2">
            {item.exampleImageUrl ? <img alt={item.title} className="max-h-72 w-full border border-blood/35 bg-theater object-contain p-3 md:col-span-2" src={item.exampleImageUrl} /> : null}
            <input className="machine-input px-2 py-2 text-xs md:col-span-2" onChange={(event) => patch({ title: event.target.value })} value={item.title} />
            <textarea className="machine-input min-h-20 text-xs md:col-span-2" onChange={(event) => patch({ description: event.target.value })} placeholder="description" value={item.description ?? ""} />
            <textarea className="machine-input min-h-20 text-xs" onChange={(event) => patch({ originContext: event.target.value })} placeholder="origin context" value={item.originContext ?? ""} />
            <textarea className="machine-input min-h-20 text-xs" onChange={(event) => patch({ whyItWorks: event.target.value })} placeholder="why it works" value={item.whyItWorks ?? ""} />
            <textarea className="machine-input min-h-20 text-xs" onChange={(event) => patch({ usagePattern: event.target.value })} placeholder="usage pattern" value={item.usagePattern ?? ""} />
            <textarea className="machine-input min-h-20 text-xs" onChange={(event) => patch({ captionLogic: event.target.value })} placeholder="caption logic" value={item.captionLogic ?? ""} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ sourceUrl: event.target.value })} placeholder="source url" value={item.sourceUrl ?? ""} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ sourceName: event.target.value })} placeholder="source name" value={item.sourceName ?? ""} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ tags: list(event.target.value) })} placeholder="tags" value={item.tags.join(", ")} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ categories: list(event.target.value) })} placeholder="categories" value={item.categories.join(", ")} />
            <input className="machine-input px-2 py-2 text-xs md:col-span-2" onChange={(event) => patch({ culturalDomains: list(event.target.value) })} placeholder="cultural domains" value={item.culturalDomains.join(", ")} />
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ relevanceStatus: event.target.value as MemeRelevanceStatus })} value={item.relevanceStatus}>{MEME_RELEVANCE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ assetStatus: event.target.value as MemeAssetStatus })} value={item.assetStatus}>{MEME_ASSET_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ licenseStatus: event.target.value as AssetLicenseStatus })} value={item.licenseStatus}>{ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch({ safetyStatus: event.target.value as AssetSafetyStatus })} value={item.safetyStatus}>{ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
            <textarea className="machine-input min-h-20 text-xs md:col-span-2" onChange={(event) => patch({ notes: event.target.value })} placeholder="notes" value={item.notes ?? ""} />
            <label className="border border-dashed border-blood/40 p-3 text-center text-[10px] uppercase tracking-[0.14em] text-muted md:col-span-2">
              {busy ? "Uploading..." : "Upload local reference image"}
              <input accept="image/*" className="sr-only" onChange={uploadReference} type="file" />
            </label>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel label="Quick Actions">
            <div className="grid gap-2">
              <ArcadeButton className="px-3 py-2" onClick={() => patch({ assetStatus: "needs_redraw" })} type="button" variant="secondary">Mark Needs Redraw</ArcadeButton>
              <ArcadeButton className="px-3 py-2" onClick={() => patch({ assetStatus: "blocked", safetyStatus: "blocked" })} type="button" variant="quiet">Mark Blocked</ArcadeButton>
            </div>
          </Panel>

          <Panel label="Material Conversion">
            {needsWarning ? (
              <p className="mb-3 border border-gold/45 bg-gold/10 p-3 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-gold">
                Warning: this reference is still review-required, archive-only, or needs license. Conversion preserves that metadata for Material Bank review.
              </p>
            ) : null}
            {blocked(item) ? <p className="mb-3 border border-alert/45 bg-alert/10 p-3 text-[10px] uppercase tracking-[0.12em] text-alert">Blocked items cannot be converted.</p> : null}
            <label className="mb-3 flex items-start gap-2 border border-blood/35 p-3 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted">
              <input checked={confirmedRights} className="mt-1 size-4 accent-[#e6384f]" onChange={(event) => setConfirmedRights(event.target.checked)} type="checkbox" />
              I confirm we have rights or internal approval to import this reference into Material Bank.
            </label>
            <ArcadeButton className="w-full px-3 py-2" disabled={!canConvert || busy} onClick={createMaterial} type="button">
              Create Material Asset from this
            </ArcadeButton>
          </Panel>

          <Panel label="Examples">
            <form className="mb-4 space-y-2" onSubmit={addExample}>
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setExampleImageUrl(event.target.value)} placeholder="example image URL" value={exampleImageUrl} />
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setExampleSourceUrl(event.target.value)} placeholder="source URL" value={exampleSourceUrl} />
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setExampleCaption(event.target.value)} placeholder="caption text" value={exampleCaption} />
              <textarea className="machine-input min-h-16 text-xs" onChange={(event) => setExampleNotes(event.target.value)} placeholder="notes" value={exampleNotes} />
              <ArcadeButton className="w-full px-3 py-2" disabled={busy} type="submit" variant="secondary">Add Example</ArcadeButton>
            </form>
            <div className="space-y-2">
              {examples.length ? examples.map((example) => (
                <article className="border border-blood/35 bg-theater p-3" key={example.id}>
                  {example.imageUrl ? <img alt={example.captionText ?? "example"} className="mb-2 max-h-32 w-full object-contain" src={example.imageUrl} /> : null}
                  <p className="text-[10px] uppercase tracking-[0.12em] text-bone">{example.captionText ?? "No caption"}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted">{example.sourceUrl ?? "manual example"}</p>
                  {example.notes ? <p className="mt-2 text-[10px] text-muted">{example.notes}</p> : null}
                </article>
              )) : <p className="border border-dashed border-blood/35 p-3 text-center text-[10px] uppercase tracking-[0.12em] text-muted">No examples yet.</p>}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
