"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { ensureGuestUser } from "@/lib/game/guest";
import { backendLabel } from "@/lib/game/service";
import {
  addAssetToSection,
  deleteThemeSection,
  getMaterialAssets,
  getThemeManifest,
  normalizeSectionCategory,
  removeAssetFromSection,
  saveThemeSection,
  themeManifestToKit,
} from "@/lib/game/material-bank";
import type { MaterialAsset, ThemeManifest } from "@/lib/game/types";
import { KitDetailPreview } from "@/components/game/kit-preview";
import { generateBattlePack } from "@/lib/game/battle-pack-generator";
import { computeRoleDistribution, roleBadgeLabel, roleMixWarnings } from "@/lib/game/asset-taxonomy";
import { scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";
import {
  attachDatasetReferenceToTheme,
  getMemeDatasetItems,
  getThemeDatasetReferences,
} from "@/lib/game/meme-dataset";
import type { MemeDatasetItem, ThemeDatasetReference } from "@/lib/game/types";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function ThemeBuilderClient({ themeId }: { themeId: string }) {
  const [manifest, setManifest] = useState<ThemeManifest | null>(null);
  const [assets, setAssets] = useState<MaterialAsset[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sectionType, setSectionType] = useState("ui-elements");
  const [minAssets, setMinAssets] = useState(0);
  const [maxAssets, setMaxAssets] = useState(12);
  const [required, setRequired] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [packPreview, setPackPreview] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [datasetSearch, setDatasetSearch] = useState("");
  const [datasetItems, setDatasetItems] = useState<MemeDatasetItem[]>([]);
  const [datasetReferences, setDatasetReferences] = useState<ThemeDatasetReference[]>([]);
  const [error, setError] = useState<string | null>(null);
  const selectedSection = manifest?.sections.find((section) => section.id === selectedSectionId) ?? manifest?.sections[0];

  const refresh = useCallback(async () => {
    const [nextManifest, nextAssets, nextDataset, nextReferences] = await Promise.all([
      getThemeManifest(themeId),
      getMaterialAssets(),
      getMemeDatasetItems(),
      getThemeDatasetReferences(themeId),
    ]);
    setManifest(nextManifest);
    setAssets(nextAssets);
    setDatasetItems(nextDataset);
    setDatasetReferences(nextReferences);
    if (!selectedSectionId) setSelectedSectionId(nextManifest?.sections[0]?.id ?? null);
  }, [selectedSectionId, themeId]);

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load builder."));
  }, [refresh, themeId]);

  async function submitSection(event: FormEvent) {
    event.preventDefault();
    if (!manifest) return;
    setError(null);
    try {
      const saved = await saveThemeSection({
        id: editingSectionId ?? undefined,
        themeId: manifest.theme.id,
        name,
        slug: slugify(name),
        sectionType,
        minAssetsPerBattle: minAssets,
        maxAssetsPerBattle: maxAssets,
        required,
        sortOrder: editingSectionId
          ? manifest.sections.find((section) => section.id === editingSectionId)?.sortOrder ?? manifest.sections.length
          : manifest.sections.length,
      });
      setName("");
      setEditingSectionId(null);
      setSelectedSectionId(saved.id);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Section save failed.");
    }
  }

  async function add(assetId: string) {
    if (!selectedSection) return;
    await addAssetToSection(selectedSection.id, assetId);
    await refresh();
  }

  function editSelectedSection() {
    if (!selectedSection) return;
    setEditingSectionId(selectedSection.id);
    setName(selectedSection.name);
    setSectionType(selectedSection.sectionType);
    setMinAssets(selectedSection.minAssetsPerBattle);
    setMaxAssets(selectedSection.maxAssetsPerBattle);
    setRequired(selectedSection.required);
  }

  async function previewPack() {
    if (!manifest) return;
    const preview = await generateBattlePack({
      battleId: null,
      themeId: manifest.theme.id,
      mode: "random_seeded",
      entryMode: "casual",
      seed: "builder-preview",
    });
    setPackPreview(`${preview.packAssets.length} assets // seed ${preview.pack.seed}`);
  }

  const kit = manifest ? themeManifestToKit(manifest) : null;
  const themeAssets = useMemo(
    () => manifest?.sections.flatMap((section) => section.assets.map((entry) => entry.asset).filter((asset): asset is MaterialAsset => Boolean(asset))) ?? [],
    [manifest],
  );
  const roleMix = useMemo(() => computeRoleDistribution(themeAssets), [themeAssets]);
  const roleWarnings = useMemo(() => roleMixWarnings(themeAssets), [themeAssets]);
  const chemistry = useMemo(() => scoreAssetListChemistry(themeAssets), [themeAssets]);
  const bank = useMemo(() => assets.filter((asset) =>
    asset.name.toLowerCase().includes(search.toLowerCase()) ||
    asset.tags.some((tag) => tag.toLowerCase().includes(search.toLowerCase())),
  ), [assets, search]);
  const warningCount = selectedSection?.assets.filter((entry) =>
    entry.asset?.safetyStatus === "review_required" ||
    entry.asset?.safetyStatus === "local_only" ||
    entry.asset?.safetyStatus === "blocked" ||
    entry.asset?.licenseStatus === "blocked" ||
    entry.asset?.licenseStatus === "archive_only"
  ).length ?? 0;
  const datasetMatches = useMemo(() => datasetItems.filter((item) =>
    !datasetSearch ||
    `${item.title} ${item.tags.join(" ")} ${item.categories.join(" ")} ${item.usagePattern ?? ""} ${item.captionLogic ?? ""}`.toLowerCase().includes(datasetSearch.toLowerCase()),
  ), [datasetItems, datasetSearch]);

  return (
    <div className="mx-auto max-w-[1580px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Theme Assembly Theater</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">{manifest?.theme.title ?? "Theme Builder"}</h1>
          <p className="mt-2 text-sm text-muted">Assign uploaded materials into playable sections. Active battles use frozen pack snapshots.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      {!manifest ? <Panel label="Loading">Loading theme...</Panel> : (
        <div className="grid gap-5 xl:grid-cols-[360px_1fr_420px]">
          <div className="space-y-5">
            <Panel label="Sections">
              <form className="mb-4 space-y-2 border-b border-blood/30 pb-4" onSubmit={submitSection}>
                <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setName(event.target.value)} placeholder="Section name" required value={name} />
                <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setSectionType(event.target.value)} value={sectionType}>
                  {["backgrounds", "ui-elements", "crypto-objects", "face-organs", "office-objects", "effects", "text-snippets"].map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input className="machine-input px-2 py-2 text-xs" min={0} onChange={(event) => setMinAssets(Number(event.target.value))} type="number" value={minAssets} />
                  <input className="machine-input px-2 py-2 text-xs" min={1} onChange={(event) => setMaxAssets(Number(event.target.value))} type="number" value={maxAssets} />
                </div>
                <label className="flex items-center justify-between border border-blood/35 p-2 text-[10px] uppercase tracking-[0.13em] text-muted">
                  Required
                  <input checked={required} className="size-4 accent-[#e6384f]" onChange={(event) => setRequired(event.target.checked)} type="checkbox" />
                </label>
                <ArcadeButton className="w-full px-2 py-2" type="submit">{editingSectionId ? "Save Section" : "Create Section"}</ArcadeButton>
                {editingSectionId ? (
                  <ArcadeButton className="w-full px-2 py-2" onClick={() => {
                    setEditingSectionId(null);
                    setName("");
                  }} type="button" variant="quiet">Cancel Edit</ArcadeButton>
                ) : null}
              </form>
              <div className="space-y-2">
                {manifest.sections.map((section) => (
                  <button className={`w-full border p-3 text-left ${selectedSection?.id === section.id ? "border-alert bg-alert/10" : "border-blood/35 bg-theater"}`} key={section.id} onClick={() => setSelectedSectionId(section.id)} type="button">
                    <span className="block text-xs font-bold uppercase tracking-[0.13em] text-bone">{section.name}</span>
                    <span className="text-[9px] uppercase tracking-[0.12em] text-muted">{normalizeSectionCategory(section.sectionType)} {"//"} {section.assets.length} assets {"//"} {section.minAssetsPerBattle}-{section.maxAssetsPerBattle}</span>
                  </button>
                ))}
              </div>
            </Panel>
          </div>
          <Panel label={`Section Contents ${selectedSection ? `// ${selectedSection.name}` : ""}`}>
            {selectedSection ? (
              <>
                {warningCount ? <p className="mb-4 border border-gold/50 bg-gold/10 p-3 text-xs uppercase tracking-[0.12em] text-gold">{warningCount} review/archive/blocked materials in this section.</p> : null}
                <div className="mb-4 flex gap-2">
                  <ArcadeButton className="px-3 py-2" onClick={editSelectedSection} type="button" variant="secondary">Edit Section</ArcadeButton>
                  <ArcadeButton className="px-3 py-2" onClick={async () => {
                    await deleteThemeSection(selectedSection.id);
                    setSelectedSectionId(null);
                    await refresh();
                  }} type="button" variant="quiet">Delete Section</ArcadeButton>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {selectedSection.assets.map((entry) => entry.asset ? (
                    <article className="border border-blood/35 bg-theater p-2" key={entry.id}>
                      <img alt={entry.asset.name} className="h-20 w-full object-contain" src={entry.asset.thumbnailUrl ?? entry.asset.fileUrl} />
                      <p className="mt-2 truncate text-[10px] uppercase tracking-[0.12em] text-bone">{entry.asset.name}</p>
                      <button className="mt-2 text-[9px] uppercase tracking-[0.13em] text-alert" onClick={async () => {
                        await removeAssetFromSection(entry.id);
                        await refresh();
                      }} type="button">Remove</button>
                    </article>
                  ) : null)}
                </div>
              </>
            ) : <p className="text-sm text-muted">Create or select a section.</p>}
          </Panel>
          <div className="space-y-5">
            <Panel label="Material Bank">
              <input className="machine-input mb-3 px-2 py-2 text-xs" onChange={(event) => setSearch(event.target.value)} placeholder="Search assets..." value={search} />
              <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                {bank.map((asset) => (
                  <button className="border border-blood/35 bg-theater p-2 text-left hover:border-alert disabled:opacity-40" disabled={!selectedSection || asset.safetyStatus === "blocked"} key={asset.id} onClick={() => add(asset.id)} type="button">
                    <img alt={asset.name} className="h-16 w-full object-contain" src={asset.thumbnailUrl ?? asset.fileUrl} />
                    <span className="mt-2 block truncate text-[9px] uppercase tracking-[0.12em] text-bone">{asset.name}</span>
                    <span className="mt-1 flex flex-wrap gap-1 text-[8px] uppercase tracking-[0.12em]">
                      <span className="border border-alert/35 px-1 text-alert">{roleBadgeLabel(asset.memeticRole)}</span>
                      <span className="text-muted">{asset.safetyStatus}</span>
                    </span>
                  </button>
                ))}
              </div>
            </Panel>
            <Panel label="Role Distribution">
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["faces", roleMix.faces],
                  ["symbols", roleMix.symbols],
                  ["captions", roleMix.captions],
                  ["frames", roleMix.frames],
                  ["effects", roleMix.effects],
                  ["props", roleMix.props],
                ].map(([label, count]) => (
                  <div className="border border-blood/35 bg-theater p-2 text-center" key={label}>
                    <p className="text-lg font-bold text-bone">{count}</p>
                    <p className="text-[8px] uppercase tracking-[0.13em] text-muted">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[9px] uppercase tracking-[0.12em] text-muted">
                <span className="border border-blood/35 p-2">Remix avg // {roleMix.averageRemixability?.toFixed(1) ?? "n/a"}</span>
                <span className="border border-blood/35 p-2">Recognition // {roleMix.averageRecognition?.toFixed(1) ?? "n/a"}</span>
              </div>
              {roleWarnings.length ? (
                <div className="mt-3 space-y-2">
                  {roleWarnings.map((warning) => (
                    <p className="border border-gold/45 bg-gold/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-gold" key={warning}>
                      {warning}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-3 border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase tracking-[0.12em] text-monitor">
                  Role mix has playable coverage.
                </p>
              )}
            </Panel>
            <Panel label="Chemistry Score">
              <p className={chemistry.totalScore >= 65 ? "text-5xl font-black text-monitor" : "text-5xl font-black text-gold"}>
                {chemistry.totalScore}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[9px] uppercase tracking-[0.12em] text-muted">
                <span className="border border-blood/35 p-2">Role // {chemistry.roleMixScore}</span>
                <span className="border border-blood/35 p-2">Recognition // {chemistry.recognitionScore}</span>
                <span className="border border-blood/35 p-2">Remix // {chemistry.remixabilityScore}</span>
                <span className="border border-blood/35 p-2">Safety // {chemistry.safetyScore}</span>
              </div>
              <div className="mt-3 space-y-2">
                {chemistry.warnings.slice(0, 3).map((warning) => (
                  <p className="border border-gold/45 bg-gold/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-gold" key={warning}>{warning}</p>
                ))}
                {chemistry.suggestions.slice(0, 2).map((suggestion) => (
                  <p className="border border-blood/35 bg-theater p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-muted" key={suggestion}>{suggestion}</p>
                ))}
              </div>
            </Panel>
            <Panel label="Dataset Inspiration">
              <input className="machine-input mb-3 px-2 py-2 text-xs" onChange={(event) => setDatasetSearch(event.target.value)} placeholder="Search meme references..." value={datasetSearch} />
              <div className="mb-4 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Attached references</p>
                {datasetReferences.length ? datasetReferences.map((reference) => (
                  <div className="border border-blood/35 bg-theater p-2" key={reference.id}>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-bone">{reference.item?.title ?? reference.memeDatasetItemId}</p>
                    <p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-muted">{reference.item?.assetStatus ?? "reference"} {"//"} {reference.item?.relevanceStatus ?? "watching"}</p>
                  </div>
                )) : <p className="border border-dashed border-blood/30 p-3 text-center text-[10px] uppercase tracking-[0.14em] text-muted">No references attached.</p>}
              </div>
              <div className="grid max-h-[300px] gap-2 overflow-y-auto pr-1">
                {datasetMatches.map((item) => (
                  <button
                    className="border border-blood/35 bg-theater p-2 text-left hover:border-alert"
                    key={item.id}
                    onClick={async () => {
                      await attachDatasetReferenceToTheme(manifest.theme.id, item.id);
                      await refresh();
                    }}
                    type="button"
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-bone">{item.title}</span>
                    <span className="text-[9px] uppercase tracking-[0.12em] text-muted">{item.sourceName ?? "manual"} {"//"} {item.assetStatus}</span>
                  </button>
                ))}
              </div>
            </Panel>
            <Panel label="Theme Manifest Preview">
              <ArcadeButton className="mb-4 w-full px-3 py-2" onClick={previewPack} type="button" variant="secondary">
                Generate Battle Pack Preview
              </ArcadeButton>
              {packPreview ? <p className="mb-4 border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase tracking-[0.12em] text-monitor">{packPreview}</p> : null}
              {kit ? <KitDetailPreview compact kit={kit} /> : null}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
