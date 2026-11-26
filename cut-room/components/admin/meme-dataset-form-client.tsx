"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { saveMemeDatasetItem, uploadDatasetReferenceImage } from "@/lib/game/meme-dataset";
import { backendLabel } from "@/lib/game/service";
import {
  ASSET_LICENSE_STATUSES,
  ASSET_SAFETY_STATUSES,
  MEME_ASSET_STATUSES,
  MEME_RELEVANCE_STATUSES,
  type AssetLicenseStatus,
  type AssetSafetyStatus,
  type MemeAssetStatus,
  type MemeRelevanceStatus,
} from "@/lib/game/types";

function list(value: string) {
  return value.split(",").map((entry) => entry.trim()).filter(Boolean);
}

export function MemeDatasetFormClient() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [originContext, setOriginContext] = useState("");
  const [whyItWorks, setWhyItWorks] = useState("");
  const [usagePattern, setUsagePattern] = useState("");
  const [captionLogic, setCaptionLogic] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [tags, setTags] = useState("");
  const [categories, setCategories] = useState("");
  const [culturalDomains, setCulturalDomains] = useState("");
  const [relevanceStatus, setRelevanceStatus] = useState<MemeRelevanceStatus>("watching");
  const [assetStatus, setAssetStatus] = useState<MemeAssetStatus>("reference_only");
  const [licenseStatus, setLicenseStatus] = useState<AssetLicenseStatus>("review_required");
  const [safetyStatus, setSafetyStatus] = useState<AssetSafetyStatus>("review_required");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pickFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const saved = await saveMemeDatasetItem({
        title,
        description,
        originContext,
        whyItWorks,
        usagePattern,
        captionLogic,
        sourceUrl,
        sourceName,
        tags: list(tags),
        categories: list(categories),
        culturalDomains: list(culturalDomains),
        relevanceStatus,
        assetStatus,
        licenseStatus,
        safetyStatus,
        notes,
      });
      if (file) await uploadDatasetReferenceImage(saved.id, file);
      router.push(`/admin/meme-dataset/${saved.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create dataset item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Manual Reference Intake</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">New Meme Dataset Item</h1>
          <p className="mt-2 text-sm text-muted">Add cultural notes manually. Do not scrape or auto-download reference images.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <Panel label="Create Reference">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={submit}>
          <input className="machine-input px-2 py-2 text-xs md:col-span-2" onChange={(event) => setTitle(event.target.value)} placeholder="Title" required value={title} />
          <textarea className="machine-input min-h-20 text-xs md:col-span-2" onChange={(event) => setDescription(event.target.value)} placeholder="Description" value={description} />
          <textarea className="machine-input min-h-20 text-xs" onChange={(event) => setOriginContext(event.target.value)} placeholder="Origin context" value={originContext} />
          <textarea className="machine-input min-h-20 text-xs" onChange={(event) => setWhyItWorks(event.target.value)} placeholder="Why it works" value={whyItWorks} />
          <textarea className="machine-input min-h-20 text-xs" onChange={(event) => setUsagePattern(event.target.value)} placeholder="Usage pattern" value={usagePattern} />
          <textarea className="machine-input min-h-20 text-xs" onChange={(event) => setCaptionLogic(event.target.value)} placeholder="Caption logic" value={captionLogic} />
          <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setSourceUrl(event.target.value)} placeholder="Source URL / KYM URL / GIPHY URL" value={sourceUrl} />
          <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setSourceName(event.target.value)} placeholder="Source name / template name" value={sourceName} />
          <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setTags(event.target.value)} placeholder="tags, comma separated" value={tags} />
          <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setCategories(event.target.value)} placeholder="categories, comma separated" value={categories} />
          <input className="machine-input px-2 py-2 text-xs md:col-span-2" onChange={(event) => setCulturalDomains(event.target.value)} placeholder="cultural_domains, comma separated" value={culturalDomains} />
          <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setRelevanceStatus(event.target.value as MemeRelevanceStatus)} value={relevanceStatus}>{MEME_RELEVANCE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
          <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setAssetStatus(event.target.value as MemeAssetStatus)} value={assetStatus}>{MEME_ASSET_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
          <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setLicenseStatus(event.target.value as AssetLicenseStatus)} value={licenseStatus}>{ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
          <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setSafetyStatus(event.target.value as AssetSafetyStatus)} value={safetyStatus}>{ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select>
          <textarea className="machine-input min-h-20 text-xs md:col-span-2" onChange={(event) => setNotes(event.target.value)} placeholder="Notes" value={notes} />
          <label className="border border-dashed border-blood/40 p-3 text-center text-[10px] uppercase tracking-[0.14em] text-muted md:col-span-2">
            Optional local reference image
            <input accept="image/*" className="sr-only" onChange={pickFile} type="file" />
            {file ? <span className="mt-2 block text-monitor">{file.name}</span> : null}
          </label>
          <ArcadeButton className="md:col-span-2" disabled={busy} type="submit">{busy ? "Saving..." : "Create Dataset Item"}</ArcadeButton>
        </form>
      </Panel>
    </div>
  );
}
