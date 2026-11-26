"use client";

import { DragEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArcadeButton, ArcadeLink } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { computeRoleDistribution, roleBadgeLabel, roleMixWarnings } from "@/lib/game/asset-taxonomy";
import {
  buildCryptoAssetPatch,
  CRYPTO_PACK_MUTATIONS,
  CRYPTO_PACK_PROMPTS,
  CRYPTO_PACK_SECTIONS,
  cryptoPackQuality,
  kitLabUrl,
  metadataForSection,
  type CryptoPackMetadata,
  type CryptoPackSectionId,
} from "@/lib/game/crypto-pack-builder";
import { ensureGuestUser } from "@/lib/game/guest";
import {
  addAssetToSection,
  getThemeManifest,
  getThemes,
  saveTheme,
  saveThemeSection,
  updateMaterialAsset,
  uploadMaterialFiles,
} from "@/lib/game/material-bank";
import { backendLabel } from "@/lib/game/service";
import {
  ASSET_LICENSE_STATUSES,
  ASSET_SAFETY_STATUSES,
  COMPOSITION_ROLES,
  GAMEPLAY_STATUSES,
  MEMETIC_ROLES,
  type AssetLicenseStatus,
  type AssetSafetyStatus,
  type CompositionRole,
  type GameplayStatus,
  type MaterialAsset,
  type MemeticRole,
  type Theme,
  type ThemeManifest,
} from "@/lib/game/types";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function lines(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

function chips(value: string) {
  return value.split(",").map((chip) => chip.trim()).filter(Boolean);
}

function chipText(values: string[]) {
  return values.join(", ");
}

function pngFiles(files: File[]) {
  return files.filter((file) => file.type === "image/png" || file.name.toLowerCase().endsWith(".png"));
}

function DropZone({
  sectionId,
  count,
  uploading,
  onUpload,
}: {
  sectionId: CryptoPackSectionId;
  count: number;
  uploading: boolean;
  onUpload: (sectionId: CryptoPackSectionId, files: File[]) => void;
}) {
  const section = CRYPTO_PACK_SECTIONS.find((entry) => entry.id === sectionId)!;

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    onUpload(sectionId, pngFiles(Array.from(event.dataTransfer.files)));
  }

  return (
    <label
      className="block border border-dashed border-alert/40 bg-alert/5 p-4 transition hover:border-alert hover:bg-alert/10"
      onDragOver={(event) => event.preventDefault()}
      onDrop={drop}
    >
      <span className="block text-xs font-bold uppercase tracking-[0.14em] text-bone">{section.name}</span>
      <span className="mt-1 block text-[9px] uppercase tracking-[0.13em] text-muted">
        {uploading ? "Uploading..." : "Drop PNGs or click"} {"//"} {count} uploaded
      </span>
      <input
        accept="image/png"
        className="sr-only"
        multiple
        onChange={(event) => onUpload(sectionId, pngFiles(Array.from(event.target.files ?? [])))}
        type="file"
      />
    </label>
  );
}

function MetadataBatchEditor({
  sectionId,
  metadata,
  onChange,
  onApply,
  disabled,
}: {
  sectionId: CryptoPackSectionId;
  metadata: CryptoPackMetadata;
  onChange: (patch: Partial<CryptoPackMetadata>) => void;
  onApply: () => void;
  disabled: boolean;
}) {
  const section = CRYPTO_PACK_SECTIONS.find((entry) => entry.id === sectionId)!;

  return (
    <Panel label={`Bulk Metadata // ${section.name}`}>
      <div className="grid gap-2 md:grid-cols-2">
        <select className="machine-input px-2 py-2 text-xs" value={metadata.memeticRole} onChange={(event) => onChange({ memeticRole: event.target.value as MemeticRole })}>
          {MEMETIC_ROLES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
        </select>
        <select className="machine-input px-2 py-2 text-xs" value={metadata.compositionRole} onChange={(event) => onChange({ compositionRole: event.target.value as CompositionRole })}>
          {COMPOSITION_ROLES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
        </select>
        <input className="machine-input px-2 py-2 text-xs" value={chipText(metadata.culturalDomains)} onChange={(event) => onChange({ culturalDomains: chips(event.target.value) })} placeholder="cultural_domains" />
        <input className="machine-input px-2 py-2 text-xs" value={chipText(metadata.emotionalEnergy)} onChange={(event) => onChange({ emotionalEnergy: chips(event.target.value) })} placeholder="emotional_energy" />
        <select className="machine-input px-2 py-2 text-xs" value={metadata.licenseStatus} onChange={(event) => onChange({ licenseStatus: event.target.value as AssetLicenseStatus })}>
          {ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
        </select>
        <select className="machine-input px-2 py-2 text-xs" value={metadata.safetyStatus} onChange={(event) => onChange({ safetyStatus: event.target.value as AssetSafetyStatus })}>
          {ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
        </select>
        <select className="machine-input px-2 py-2 text-xs" value={metadata.gameplayStatus} onChange={(event) => onChange({ gameplayStatus: event.target.value as GameplayStatus })}>
          {GAMEPLAY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
        </select>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        {(["allowInCasual", "allowInRanked", "allowInWager"] as const).map((key) => (
          <label className="flex items-center justify-between border border-blood/35 p-2 text-[10px] uppercase tracking-[0.13em] text-muted" key={key}>
            {key}
            <input checked={metadata[key]} className="size-4 accent-[#e6384f]" onChange={(event) => onChange({ [key]: event.target.checked })} type="checkbox" />
          </label>
        ))}
      </div>
      <ArcadeButton className="mt-4 w-full px-3 py-2" disabled={disabled} onClick={onApply} type="button" variant="secondary">
        Apply To Uploaded Assets
      </ArcadeButton>
    </Panel>
  );
}

export function CryptoPackBuilderClient() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState("");
  const [manifest, setManifest] = useState<ThemeManifest | null>(null);
  const [title, setTitle] = useState("Crypto Culture Test Pack");
  const [description, setDescription] = useState("Uploaded crypto meme material for fast battle testing.");
  const [culturalContext, setCulturalContext] = useState("Crypto Twitter, chain lore, market panic, official-looking UI, and cursed reaction culture.");
  const [promptText, setPromptText] = useState(CRYPTO_PACK_PROMPTS.join("\n"));
  const [mutationText, setMutationText] = useState(CRYPTO_PACK_MUTATIONS.join("\n"));
  const [batchSectionId, setBatchSectionId] = useState<CryptoPackSectionId>("chain-symbols");
  const [metadataBySection, setMetadataBySection] = useState<Record<CryptoPackSectionId, CryptoPackMetadata>>(
    Object.fromEntries(CRYPTO_PACK_SECTIONS.map((section) => [section.id, metadataForSection(section.id)])) as unknown as Record<CryptoPackSectionId, CryptoPackMetadata>,
  );
  const [assetsBySection, setAssetsBySection] = useState<Record<CryptoPackSectionId, MaterialAsset[]>>(
    Object.fromEntries(CRYPTO_PACK_SECTIONS.map((section) => [section.id, []])) as unknown as Record<CryptoPackSectionId, MaterialAsset[]>,
  );
  const [uploadingSection, setUploadingSection] = useState<CryptoPackSectionId | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadedAssets = useMemo(() => CRYPTO_PACK_SECTIONS.flatMap((section) => assetsBySection[section.id]), [assetsBySection]);
  const manifestAssets = useMemo(
    () => manifest?.sections.flatMap((section) => section.assets.map((entry) => entry.asset).filter((asset): asset is MaterialAsset => Boolean(asset))) ?? [],
    [manifest],
  );
  const qualityAssets = uploadedAssets.length ? uploadedAssets : manifestAssets;
  const roleMix = useMemo(() => computeRoleDistribution(qualityAssets), [qualityAssets]);
  const weakWarnings = useMemo(() => roleMixWarnings(qualityAssets), [qualityAssets]);
  const quality = useMemo(() => cryptoPackQuality(qualityAssets), [qualityAssets]);
  const currentThemeId = manifest?.theme.id ?? selectedThemeId;

  const refresh = useCallback(async (themeId = selectedThemeId) => {
    const nextThemes = await getThemes();
    setThemes(nextThemes);
    if (themeId) setManifest(await getThemeManifest(themeId));
  }, [selectedThemeId]);

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load pack builder."));
  }, [refresh]);

  function loadTheme(themeId: string) {
    setSelectedThemeId(themeId);
    const theme = themes.find((candidate) => candidate.id === themeId);
    if (theme) {
      setTitle(theme.title);
      setDescription(theme.description ?? "");
      setCulturalContext(theme.culturalContext ?? "");
      setPromptText((theme.promptBank.length ? theme.promptBank : CRYPTO_PACK_PROMPTS).join("\n"));
      setMutationText((theme.mutationRules.length ? theme.mutationRules : CRYPTO_PACK_MUTATIONS).join("\n"));
    }
    refresh(themeId).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load theme."));
  }

  async function ensureTheme() {
    const saved = await saveTheme({
      id: selectedThemeId || undefined,
      title,
      slug: selectedThemeId ? undefined : slugify(title),
      description,
      culturalContext,
      status: "draft",
      promptBank: lines(promptText),
      mutationRules: lines(mutationText),
    });
    setSelectedThemeId(saved.id);
    setManifest(await getThemeManifest(saved.id));
    await refresh(saved.id);
    return saved;
  }

  async function upload(sectionId: CryptoPackSectionId, files: File[]) {
    if (!files.length) {
      setError("This builder accepts PNG files only. No PNGs were found in that drop.");
      return;
    }
    setError(null);
    setUploadingSection(sectionId);
    try {
      const metadata = metadataBySection[sectionId];
      const uploaded = await uploadMaterialFiles(files);
      const patched = await Promise.all(uploaded.map((asset) => updateMaterialAsset(asset.id, buildCryptoAssetPatch(sectionId, metadata))));
      setAssetsBySection((current) => ({ ...current, [sectionId]: [...current[sectionId], ...patched] }));
      setNotice(`${patched.length} asset(s) uploaded to ${CRYPTO_PACK_SECTIONS.find((section) => section.id === sectionId)?.name}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setUploadingSection(null);
    }
  }

  async function applyBatchMetadata() {
    const assets = assetsBySection[batchSectionId];
    if (!assets.length) return;
    setBusy(true);
    setError(null);
    try {
      const metadata = metadataBySection[batchSectionId];
      const patched = await Promise.all(assets.map((asset) => updateMaterialAsset(asset.id, buildCryptoAssetPatch(batchSectionId, metadata))));
      setAssetsBySection((current) => ({ ...current, [batchSectionId]: patched }));
      setNotice(`Batch metadata applied to ${patched.length} asset(s).`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Batch metadata update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createSectionsAndAssign() {
    setBusy(true);
    setError(null);
    try {
      const theme = await ensureTheme();
      for (let index = 0; index < CRYPTO_PACK_SECTIONS.length; index += 1) {
        const section = CRYPTO_PACK_SECTIONS[index];
        const existing = (await getThemeManifest(theme.id))?.sections.find((candidate) => candidate.slug === section.slug);
        const savedSection = await saveThemeSection({
          id: existing?.id,
          themeId: theme.id,
          name: section.name,
          slug: section.slug,
          sectionType: section.sectionType,
          minAssetsPerBattle: section.minAssetsPerBattle,
          maxAssetsPerBattle: section.maxAssetsPerBattle,
          required: section.required,
          sortOrder: index,
        });
        for (const asset of assetsBySection[section.id]) {
          await addAssetToSection(savedSection.id, asset.id);
        }
      }
      setManifest(await getThemeManifest(theme.id));
      setNotice("Theme sections created and uploaded assets assigned.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create theme sections.");
    } finally {
      setBusy(false);
    }
  }

  function setMetadata(sectionId: CryptoPackSectionId, patch: Partial<CryptoPackMetadata>) {
    setMetadataBySection((current) => ({
      ...current,
      [sectionId]: { ...current[sectionId], ...patch },
    }));
  }

  return (
    <div className="mx-auto max-w-[1680px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Admin Culture Intake</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Crypto Culture Pack Builder</h1>
          <p className="mt-2 text-sm text-muted">Upload PNGs, classify their meme roles, freeze them into Theme sections, then test the chemistry in Kit Lab.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      {notice ? <p className="mb-4 border border-monitor/45 bg-monitor/10 p-3 text-sm uppercase tracking-[0.12em] text-monitor">{notice}</p> : null}

      <div className="grid gap-5 xl:grid-cols-[390px_1fr_430px]">
        <div className="space-y-5">
          <Panel label="Step 1 // Theme">
            <label className="machine-label mb-2 block" htmlFor="crypto-theme-select">Create or select theme</label>
            <select className="machine-input mb-3 px-2 py-2 text-xs" id="crypto-theme-select" onChange={(event) => loadTheme(event.target.value)} value={selectedThemeId}>
              <option value="">New crypto culture theme</option>
              {themes.map((theme) => <option key={theme.id} value={theme.id}>{theme.title}</option>)}
            </select>
            <input className="machine-input mb-2 px-2 py-2 text-xs" onChange={(event) => setTitle(event.target.value)} placeholder="Theme title" value={title} />
            <textarea className="machine-input mb-2 min-h-20 text-xs" onChange={(event) => setDescription(event.target.value)} placeholder="Description" value={description} />
            <textarea className="machine-input min-h-24 text-xs" onChange={(event) => setCulturalContext(event.target.value)} placeholder="Cultural context" value={culturalContext} />
          </Panel>

          <Panel label="Prompt Bank">
            <textarea className="machine-input min-h-48 text-xs" onChange={(event) => setPromptText(event.target.value)} value={promptText} />
          </Panel>

          <Panel label="Mutation Rules">
            <textarea className="machine-input min-h-48 text-xs" onChange={(event) => setMutationText(event.target.value)} value={mutationText} />
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel label="Step 2 // Upload PNGs By Section">
            <div className="grid gap-3 md:grid-cols-2">
              {CRYPTO_PACK_SECTIONS.map((section) => (
                <DropZone
                  count={assetsBySection[section.id].length}
                  key={section.id}
                  onUpload={upload}
                  sectionId={section.id}
                  uploading={uploadingSection === section.id}
                />
              ))}
            </div>
          </Panel>

          <Panel label="Uploaded Assets">
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
              {uploadedAssets.length ? uploadedAssets.map((asset) => (
                <article className="border border-blood/35 bg-theater p-2" key={asset.id}>
                  <img alt={asset.name} className="h-24 w-full object-contain" src={asset.thumbnailUrl ?? asset.fileUrl} />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="truncate text-[10px] uppercase tracking-[0.12em] text-bone">{asset.name}</p>
                    <span className="border border-alert/40 px-1 text-[8px] uppercase tracking-[0.11em] text-alert">{roleBadgeLabel(asset.memeticRole)}</span>
                  </div>
                  <p className="mt-1 text-[8px] uppercase tracking-[0.12em] text-muted">{asset.licenseStatus} {"//"} {asset.safetyStatus}</p>
                </article>
              )) : <p className="col-span-full border border-dashed border-blood/35 p-6 text-center text-xs uppercase tracking-[0.13em] text-muted">No PNGs uploaded yet.</p>}
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel label="Step 3 // Batch Tagging">
            <select className="machine-input mb-3 px-2 py-2 text-xs" onChange={(event) => setBatchSectionId(event.target.value as CryptoPackSectionId)} value={batchSectionId}>
              {CRYPTO_PACK_SECTIONS.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
            </select>
          </Panel>
          <MetadataBatchEditor
            disabled={busy || assetsBySection[batchSectionId].length === 0}
            metadata={metadataBySection[batchSectionId]}
            onApply={applyBatchMetadata}
            onChange={(patch) => setMetadata(batchSectionId, patch)}
            sectionId={batchSectionId}
          />

          <Panel label="Step 4 // Auto-Create Sections">
            <p className="mb-4 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted">
              Creates Chain Symbols, Reaction Faces, Market Objects, Caption Grafts, Interface Frames, Effects, and Backdrops, then assigns uploaded assets.
            </p>
            <ArcadeButton className="w-full px-3 py-2" disabled={busy || !title.trim()} onClick={createSectionsAndAssign} type="button">
              Create Sections & Assign
            </ArcadeButton>
          </Panel>

          <Panel label="Step 5 // Pack Quality Check">
            <div className="grid grid-cols-3 gap-2">
              {[
                ["faces", roleMix.faces],
                ["symbols", roleMix.symbols],
                ["captions", roleMix.captions],
                ["frames", roleMix.frames],
                ["effects", roleMix.effects],
                ["backs", roleMix.backgrounds],
              ].map(([label, count]) => (
                <div className="border border-blood/35 bg-theater p-2 text-center" key={label}>
                  <p className="text-lg font-bold text-bone">{count}</p>
                  <p className="text-[8px] uppercase tracking-[0.12em] text-muted">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {CRYPTO_PACK_SECTIONS.map((section) => (
                <span className="border border-blood/35 px-2 py-1 text-[9px] uppercase tracking-[0.11em] text-muted" key={section.id}>
                  {section.name} {"//"} {quality.sectionCounts[section.id] ?? 0}
                </span>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              {[...weakWarnings, ...quality.safetyWarnings.slice(0, 3), ...quality.recognitionWarnings.slice(0, 2)].slice(0, 7).map((warning) => (
                <p className="border border-gold/45 bg-gold/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-gold" key={warning}>
                  {warning}
                </p>
              ))}
              {!qualityAssets.length ? (
                <p className="border border-dashed border-blood/35 p-3 text-[10px] uppercase tracking-[0.12em] text-muted">Upload assets to run the pack diagnosis.</p>
              ) : !weakWarnings.length && !quality.safetyWarnings.length && !quality.recognitionWarnings.length ? (
                <p className="border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase tracking-[0.12em] text-monitor">Pack looks battle-testable.</p>
              ) : null}
            </div>
          </Panel>

          <Panel label="Step 6 // Test">
            {currentThemeId ? (
              <ArcadeLink className="w-full px-3 py-2" href={kitLabUrl(currentThemeId)} variant="secondary">
                Test This Pack
              </ArcadeLink>
            ) : (
              <p className="text-xs uppercase tracking-[0.12em] text-muted">Create or select a theme first.</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
