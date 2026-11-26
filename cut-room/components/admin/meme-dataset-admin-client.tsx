"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { ensureGuestUser } from "@/lib/game/guest";
import { backendLabel } from "@/lib/game/service";
import {
  ASSET_LICENSE_STATUSES,
  ASSET_SAFETY_STATUSES,
  MEME_ASSET_STATUSES,
  MEME_RELEVANCE_STATUSES,
  type AssetLicenseStatus,
  type AssetSafetyStatus,
  type MemeAssetStatus,
  type MemeDatasetItem,
  type MemeRelevanceStatus,
} from "@/lib/game/types";
import {
  createMaterialAssetFromDatasetItem,
  datasetItemCanBecomeMaterial,
  getMemeDatasetItems,
  saveMemeDatasetItem,
  updateMemeDatasetItem,
  uploadDatasetReferenceImage,
} from "@/lib/game/meme-dataset";

function list(value: string) {
  return value.split(",").map((entry) => entry.trim()).filter(Boolean);
}

function emptyDraft(): Partial<MemeDatasetItem> & { title: string } {
  return {
    title: "",
    relevanceStatus: "watching",
    assetStatus: "reference_only",
    licenseStatus: "review_required",
    safetyStatus: "review_required",
    tags: [],
    categories: [],
    culturalDomains: [],
  };
}

function badgeClass(value: string) {
  if (value === "blocked" || value === "needs_license") return "border-alert/60 bg-alert/10 text-alert";
  if (value === "playable_asset" || value === "production_safe" || value === "evergreen") return "border-monitor/50 bg-monitor/10 text-monitor";
  return "border-gold/45 bg-gold/10 text-gold";
}

export function MemeDatasetAdminClient() {
  const [items, setItems] = useState<MemeDatasetItem[]>([]);
  const [draft, setDraft] = useState(emptyDraft());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [relevance, setRelevance] = useState<MemeRelevanceStatus | "all">("all");
  const [assetStatus, setAssetStatus] = useState<MemeAssetStatus | "all">("all");
  const [licenseStatus, setLicenseStatus] = useState<AssetLicenseStatus | "all">("all");
  const [safetyStatus, setSafetyStatus] = useState<AssetSafetyStatus | "all">("all");
  const [culturalDomain, setCulturalDomain] = useState("all");
  const [tag, setTag] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = items.find((item) => item.id === selectedId) ?? items[0] ?? null;

  const refresh = useCallback(async () => {
    const next = await getMemeDatasetItems();
    setItems(next);
    setSelectedId((current) => current ?? next[0]?.id ?? null);
  }, []);

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load meme dataset."));
  }, [refresh]);

  const visible = useMemo(() => items.filter((item) => {
    const haystack = [
      item.title,
      item.description,
      item.sourceName,
      item.sourceUrl,
      item.tags.join(" "),
      item.categories.join(" "),
      item.culturalDomains.join(" "),
      item.whyItWorks,
      item.usagePattern,
      item.captionLogic,
    ].filter(Boolean).join(" ").toLowerCase();
    return (!query || haystack.includes(query.toLowerCase())) &&
      (relevance === "all" || item.relevanceStatus === relevance) &&
      (assetStatus === "all" || item.assetStatus === assetStatus) &&
      (licenseStatus === "all" || item.licenseStatus === licenseStatus) &&
      (safetyStatus === "all" || item.safetyStatus === safetyStatus) &&
      (culturalDomain === "all" || item.culturalDomains.includes(culturalDomain)) &&
      (tag === "all" || item.tags.includes(tag));
  }), [assetStatus, culturalDomain, items, licenseStatus, query, relevance, safetyStatus, tag]);
  const culturalDomains = useMemo(() => Array.from(new Set(items.flatMap((item) => item.culturalDomains))).sort(), [items]);
  const tags = useMemo(() => Array.from(new Set(items.flatMap((item) => item.tags))).sort(), [items]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const saved = await saveMemeDatasetItem(draft);
      setDraft(emptyDraft());
      setSelectedId(saved.id);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Dataset save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function patch(item: MemeDatasetItem, update: Partial<MemeDatasetItem>) {
    const saved = await updateMemeDatasetItem(item.id, update);
    setItems((current) => current.map((candidate) => candidate.id === item.id ? saved : candidate));
  }

  async function uploadReference(event: ChangeEvent<HTMLInputElement>) {
    if (!selected) return;
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const saved = await uploadDatasetReferenceImage(selected.id, file);
      setItems((current) => current.map((candidate) => candidate.id === selected.id ? saved : candidate));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reference upload failed.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function createMaterial() {
    if (!selected) return;
      if (!window.confirm("Confirm you have rights to use this asset in public battles.")) return;
    setBusy(true);
    setError(null);
    try {
      await createMaterialAssetFromDatasetItem(selected, { confirmedRights: true });
      setError("Material Asset created. Review it in Material Bank before adding it to a Theme.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Material import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1580px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Reference Intake</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Meme Dataset</h1>
          <p className="mt-2 text-sm text-muted">Collect cultural notes, source references, and redraw/licensing status before materials enter play.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link className="border border-alert/45 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-alert hover:bg-alert hover:text-theater" href="/admin/meme-dataset/new">New Item</Link>
          <Link className="border border-monitor/45 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-monitor hover:bg-monitor hover:text-theater" href="/admin/meme-dataset/giphy">GIPHY Search</Link>
          <StatusLamp active label={backendLabel()} />
        </div>
      </header>
      {error ? <p className={`mb-4 border p-3 text-sm ${error.includes("created") ? "border-monitor/45 bg-monitor/10 text-monitor" : "border-alert/50 bg-alert/10 text-alert"}`}>{error}</p> : null}
      <div className="grid gap-5 xl:grid-cols-[360px_1fr_430px]">
        <Panel label="Create Reference">
          <form className="space-y-3" onSubmit={create}>
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="Template / meme title" required value={draft.title} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setDraft((current) => ({ ...current, sourceUrl: event.target.value }))} placeholder="KYM URL, GIPHY URL, source URL" value={draft.sourceUrl ?? ""} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setDraft((current) => ({ ...current, sourceName: event.target.value }))} placeholder="Source name, e.g. KnowYourMeme" value={draft.sourceName ?? ""} />
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setDraft((current) => ({ ...current, categories: list(event.target.value) }))} placeholder="categories, comma separated" value={draft.categories?.join(", ") ?? ""} />
            <textarea className="machine-input min-h-20 text-xs" onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} placeholder="Description / KYM template notes" value={draft.description ?? ""} />
            <ArcadeButton className="w-full px-3 py-2" disabled={busy} type="submit">{busy ? "Saving..." : "Create Item"}</ArcadeButton>
          </form>
        </Panel>
        <Panel label="Dataset Index">
          <div className="mb-4 grid gap-2 md:grid-cols-4 xl:grid-cols-7">
            <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setQuery(event.target.value)} placeholder="Search notes/tags/source..." value={query} />
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setRelevance(event.target.value as MemeRelevanceStatus | "all")} value={relevance}>
              <option value="all">All relevance</option>
              {MEME_RELEVANCE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setAssetStatus(event.target.value as MemeAssetStatus | "all")} value={assetStatus}>
              <option value="all">All asset states</option>
              {MEME_ASSET_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setLicenseStatus(event.target.value as AssetLicenseStatus | "all")} value={licenseStatus}>
              <option value="all">All licenses</option>
              {ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setSafetyStatus(event.target.value as AssetSafetyStatus | "all")} value={safetyStatus}>
              <option value="all">All safety</option>
              {ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setCulturalDomain(event.target.value)} value={culturalDomain}>
              <option value="all">All domains</option>
              {culturalDomains.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setTag(event.target.value)} value={tag}>
              <option value="all">All tags</option>
              {tags.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {visible.map((item) => (
              <article className={`border bg-theater p-3 hover:border-alert ${selected?.id === item.id ? "border-alert" : "border-blood/35"}`} key={item.id}>
                <button className="block w-full text-left" onClick={() => setSelectedId(item.id)} type="button">
                  {item.exampleImageUrl ? <img alt={item.title} className="mb-3 h-24 w-full object-contain" src={item.exampleImageUrl} /> : null}
                  <span className="block text-xs font-bold uppercase tracking-[0.13em] text-bone">{item.title}</span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {[item.relevanceStatus, item.assetStatus, item.safetyStatus].map((entry) => <span className={`border px-2 py-1 text-[8px] uppercase tracking-[0.1em] ${badgeClass(entry)}`} key={entry}>{entry}</span>)}
                  </span>
                  <span className="mt-2 block truncate text-[10px] uppercase tracking-[0.12em] text-muted">{item.sourceName ?? "manual"} {item.sourceUrl ? "// linked" : ""}</span>
                </button>
                <Link className="mt-3 inline-block border border-alert/40 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-alert hover:bg-alert hover:text-theater" href={`/admin/meme-dataset/${item.id}`}>
                  Open Detail
                </Link>
              </article>
            ))}
          </div>
        </Panel>
        <Panel label="Cultural Dossier" className="self-start xl:sticky xl:top-5">
          {selected ? (
            <div className="space-y-3">
              {selected.exampleImageUrl ? <img alt={selected.title} className="max-h-48 w-full border border-blood/35 bg-theater object-contain p-2" src={selected.exampleImageUrl} /> : null}
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { title: event.target.value })} value={selected.title} />
              <div className="grid grid-cols-2 gap-2">
                <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { relevanceStatus: event.target.value as MemeRelevanceStatus })} value={selected.relevanceStatus}>{MEME_RELEVANCE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
                <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { assetStatus: event.target.value as MemeAssetStatus })} value={selected.assetStatus}>{MEME_ASSET_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
                <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { licenseStatus: event.target.value as AssetLicenseStatus })} value={selected.licenseStatus}>{ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
                <select className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { safetyStatus: event.target.value as AssetSafetyStatus })} value={selected.safetyStatus}>{ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
              </div>
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { sourceUrl: event.target.value })} placeholder="KYM/source URL" value={selected.sourceUrl ?? ""} />
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { sourceName: event.target.value })} placeholder="source name / template name" value={selected.sourceName ?? ""} />
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { tags: list(event.target.value) })} placeholder="tags" value={selected.tags.join(", ")} />
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => patch(selected, { culturalDomains: list(event.target.value) })} placeholder="cultural domains" value={selected.culturalDomains.join(", ")} />
              <textarea className="machine-input min-h-16 text-xs" onChange={(event) => patch(selected, { originContext: event.target.value })} placeholder="origin context" value={selected.originContext ?? ""} />
              <textarea className="machine-input min-h-16 text-xs" onChange={(event) => patch(selected, { whyItWorks: event.target.value })} placeholder="why it works" value={selected.whyItWorks ?? ""} />
              <textarea className="machine-input min-h-16 text-xs" onChange={(event) => patch(selected, { usagePattern: event.target.value })} placeholder="usage pattern" value={selected.usagePattern ?? ""} />
              <textarea className="machine-input min-h-16 text-xs" onChange={(event) => patch(selected, { captionLogic: event.target.value })} placeholder="caption logic" value={selected.captionLogic ?? ""} />
              <textarea className="machine-input min-h-20 text-xs" onChange={(event) => patch(selected, { notes: event.target.value })} placeholder="notes" value={selected.notes ?? ""} />
              <label className="block border border-dashed border-blood/40 p-3 text-center text-[10px] uppercase tracking-[0.14em] text-muted">
                {busy ? "Uploading..." : "Upload local reference image"}
                <input accept="image/*" className="sr-only" onChange={uploadReference} type="file" />
              </label>
              <ArcadeButton className="w-full px-3 py-2" disabled={!datasetItemCanBecomeMaterial(selected, true) || busy} onClick={createMaterial} type="button">
                Create Material Asset from this
              </ArcadeButton>
              {!datasetItemCanBecomeMaterial(selected, true) ? <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Requires an image/reference URL, rights confirmation, and a non-blocked status.</p> : null}
            </div>
          ) : <p className="text-sm text-muted">Create or select a reference.</p>}
        </Panel>
      </div>
    </div>
  );
}
