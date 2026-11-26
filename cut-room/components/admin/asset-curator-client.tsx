"use client";

import { ChangeEvent, DragEvent, useEffect, useMemo, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { roleBadgeLabel, computeRoleDistribution, roleMixWarnings } from "@/lib/game/asset-taxonomy";
import {
  ASSET_LICENSE_STATUSES,
  ASSET_SAFETY_STATUSES,
  COMPOSITION_ROLES,
  GAMEPLAY_STATUSES,
  MEMETIC_ROLES,
  RECOGNITION_LEVELS,
  type AssetLicenseStatus,
  type AssetSafetyStatus,
  type CompositionRole,
  type GameplayStatus,
  type MaterialAsset,
  type MaterialAssetFeedback,
  type MemeticRole,
  type RecognitionLevel,
  type Theme,
  type ThemeManifest,
} from "@/lib/game/types";
import { ensureGuestUser } from "@/lib/game/guest";
import { backendLabel } from "@/lib/game/service";
import {
  addAssetToSection,
  getMaterialAssets,
  getThemeManifest,
  getThemes,
  removeAssetFromSection,
  saveTheme,
  saveThemeSection,
  updateMaterialAsset,
  uploadMaterialFiles,
} from "@/lib/game/material-bank";
import {
  applyBulkMetadata,
  assetCuratorUploadDefaults,
  createCryptoCultureThemeTemplate,
  createTemporaryThemeFromSelection,
  duplicateCuratorMetadata,
  getMaterialAssetFeedback,
  manyReviewRequiredWarning,
  parseChipInput,
  saveMaterialAssetFeedback,
  soloBattleUrl,
  testCanvasUrl,
  themeDisplayName,
  type BulkMetadataInput,
} from "@/lib/game/asset-curator";
import { chemistryLabel, scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";

type Assignment = {
  themeId: string;
  themeTitle: string;
  sectionId: string;
  sectionName: string;
  sectionAssetId: string;
};

type AssignedFilter = "all" | "assigned" | "unassigned";

const CHIP_PLACEHOLDER = "comma, separated, chips";

function chipString(value: string[]) {
  return value.join(", ");
}

function scoreValue(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(1, Math.min(5, parsed)) : null;
}

function rolePill(role: MemeticRole | null) {
  return roleBadgeLabel(role);
}

export function AssetCuratorClient() {
  const [assets, setAssets] = useState<MaterialAsset[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [manifests, setManifests] = useState<Record<string, ThemeManifest>>({});
  const [feedback, setFeedback] = useState<MaterialAssetFeedback[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newAssetIds, setNewAssetIds] = useState<Set<string>>(new Set());
  const [lastIndex, setLastIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<MemeticRole | "all">("all");
  const [gameplayFilter, setGameplayFilter] = useState<GameplayStatus | "all">("all");
  const [safetyFilter, setSafetyFilter] = useState<AssetSafetyStatus | "all">("all");
  const [licenseFilter, setLicenseFilter] = useState<AssetLicenseStatus | "all">("all");
  const [assignedFilter, setAssignedFilter] = useState<AssignedFilter>("all");
  const [themeFilter, setThemeFilter] = useState<string>("all");
  const [sectionFilter, setSectionFilter] = useState<string>("all");

  const [selectedThemeId, setSelectedThemeId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [newThemeTitle, setNewThemeTitle] = useState("Crypto Culture Theme");
  const [newSectionName, setNewSectionName] = useState("Reaction Faces");
  const [newSectionType, setNewSectionType] = useState("face-organs");
  const [bulkInput, setBulkInput] = useState<BulkMetadataInput>({});

  const selected = assets.find((asset) => asset.id === selectedId) ?? assets.find((asset) => selectedIds.has(asset.id)) ?? assets[0] ?? null;
  const selectedAssets = assets.filter((asset) => selectedIds.has(asset.id));
  const selectedTheme = useMemo(() => themes.find((theme) => theme.id === selectedThemeId) ?? null, [selectedThemeId, themes]);
  const selectedManifest = useMemo(() => selectedThemeId ? manifests[selectedThemeId] ?? null : null, [manifests, selectedThemeId]);
  const selectedSections = useMemo(() => selectedManifest?.sections ?? [], [selectedManifest]);

  async function refreshAll() {
    const [nextAssets, nextThemes, nextFeedback] = await Promise.all([
      getMaterialAssets(),
      getThemes(),
      getMaterialAssetFeedback(),
    ]);
    const nextManifests: Record<string, ThemeManifest> = {};
    await Promise.all(nextThemes.map(async (theme) => {
      const manifest = await getThemeManifest(theme.id).catch(() => null);
      if (manifest) nextManifests[theme.id] = manifest;
    }));
    setAssets(nextAssets);
    setThemes(nextThemes);
    setFeedback(nextFeedback);
    setManifests(nextManifests);
    setSelectedThemeId((current) => current || nextThemes[0]?.id || "");
    setSelectedSectionId((current) => current || nextManifests[nextThemes[0]?.id]?.sections[0]?.id || "");
  }

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refreshAll().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load curator data."));
  }, []);

  useEffect(() => {
    const firstSection = selectedManifest?.sections[0]?.id ?? "";
    if (selectedThemeId && !selectedSections.some((section) => section.id === selectedSectionId)) {
      setSelectedSectionId(firstSection);
    }
  }, [selectedThemeId, selectedManifest, selectedSectionId, selectedSections]);

  const assignmentsByAsset = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    Object.values(manifests).forEach((manifest) => {
      manifest.sections.forEach((section) => {
        section.assets.forEach((entry) => {
          const current = map.get(entry.materialAssetId) ?? [];
          current.push({
            themeId: manifest.theme.id,
            themeTitle: manifest.theme.title,
            sectionId: section.id,
            sectionName: section.name,
            sectionAssetId: entry.id,
          });
          map.set(entry.materialAssetId, current);
        });
      });
    });
    return map;
  }, [manifests]);

  const feedbackByAsset = useMemo(() => {
    const map = new Map<string, string[]>();
    feedback.forEach((entry) => {
      map.set(entry.materialAssetId, Array.from(new Set([...(map.get(entry.materialAssetId) ?? []), ...entry.feedbackTags])));
    });
    return map;
  }, [feedback]);

  const filterSections = useMemo(() => {
    if (themeFilter === "all") return Object.values(manifests).flatMap((manifest) => manifest.sections);
    return manifests[themeFilter]?.sections ?? [];
  }, [manifests, themeFilter]);

  const visible = useMemo(() => {
    const query = search.toLowerCase();
    return assets.filter((asset) => {
      const assignments = assignmentsByAsset.get(asset.id) ?? [];
      const haystack = `${asset.name} ${asset.description ?? ""} ${asset.tags.join(" ")} ${asset.culturalDomains.join(" ")} ${asset.emotionalEnergy.join(" ")} ${asset.curatorNotes ?? ""}`.toLowerCase();
      return (
        (!query || haystack.includes(query)) &&
        (roleFilter === "all" || asset.memeticRole === roleFilter) &&
        (gameplayFilter === "all" || asset.gameplayStatus === gameplayFilter) &&
        (safetyFilter === "all" || asset.safetyStatus === safetyFilter) &&
        (licenseFilter === "all" || asset.licenseStatus === licenseFilter) &&
        (assignedFilter === "all" || (assignedFilter === "assigned" ? assignments.length > 0 : assignments.length === 0)) &&
        (themeFilter === "all" || assignments.some((assignment) => assignment.themeId === themeFilter)) &&
        (sectionFilter === "all" || assignments.some((assignment) => assignment.sectionId === sectionFilter))
      );
    });
  }, [assets, assignedFilter, assignmentsByAsset, gameplayFilter, licenseFilter, roleFilter, safetyFilter, search, sectionFilter, themeFilter]);

  const themeAssets = useMemo(() => {
    return selectedManifest?.sections.flatMap((section) =>
      section.assets.map((entry) => entry.asset).filter((asset): asset is MaterialAsset => Boolean(asset)),
    ) ?? [];
  }, [selectedManifest]);

  const roleMix = useMemo(() => computeRoleDistribution(themeAssets), [themeAssets]);
  const warnings = useMemo(() => {
    const base = roleMixWarnings(themeAssets);
    const review = manyReviewRequiredWarning(themeAssets);
    return review ? [...base, review, "Pack may feel weak if review-required assets are not cleared."] : base;
  }, [themeAssets]);
  const chemistry = useMemo(() => scoreAssetListChemistry(themeAssets), [themeAssets]);

  async function upload(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setError(null);
    try {
      const created = await uploadMaterialFiles(files);
      const patched = await Promise.all(created.map((asset, index) =>
        updateMaterialAsset(asset.id, assetCuratorUploadDefaults({ name: files[index]?.name ?? asset.name, type: files[index]?.type || asset.fileType })),
      ));
      setNewAssetIds(new Set(patched.map((asset) => asset.id)));
      setSelectedIds(new Set(patched.map((asset) => asset.id)));
      setSelectedId(patched[0]?.id ?? null);
      setNotice(`Uploaded ${patched.length} asset${patched.length === 1 ? "" : "s"} into review.`);
      await refreshAll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadFromInput(event: ChangeEvent<HTMLInputElement>) {
    await upload(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  async function uploadFromDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    await upload(Array.from(event.dataTransfer.files ?? []));
  }

  function toggleAsset(assetId: string, index: number, shiftKey: boolean) {
    setSelectedId(assetId);
    setSelectedIds((current) => {
      const next = new Set(current);
      if (shiftKey && lastIndex !== null) {
        const [start, end] = [lastIndex, index].sort((a, b) => a - b);
        visible.slice(start, end + 1).forEach((asset) => next.add(asset.id));
      } else if (next.has(assetId)) {
        next.delete(assetId);
      } else {
        next.add(assetId);
      }
      return next;
    });
    setLastIndex(index);
  }

  async function patchAsset(asset: MaterialAsset, patch: Partial<MaterialAsset>) {
    const saved = await updateMaterialAsset(asset.id, patch);
    setAssets((current) => current.map((entry) => entry.id === asset.id ? saved : entry));
  }

  async function quickStatus(status: GameplayStatus) {
    if (!selected) return;
    await patchAsset(selected, {
      gameplayStatus: status,
      licenseStatus: status === "archive_only" ? "archive_only" : selected.licenseStatus,
      safetyStatus: status === "blocked" ? "blocked" : selected.safetyStatus,
      allowInCasual: status !== "blocked" && status !== "archive_only" && selected.allowInCasual,
      allowInRanked: status === "strong" ? selected.allowInRanked : false,
      allowInWager: false,
    });
  }

  async function quickFeedback(asset: MaterialAsset, tag: string) {
    const saved = await saveMaterialAssetFeedback(asset.id, [tag]);
    setFeedback((current) => [saved, ...current]);
  }

  async function applyBulk() {
    if (!selectedAssets.length) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await applyBulkMetadata(selectedAssets, bulkInput);
      if (updated.length) {
        setAssets((current) => current.map((asset) => updated.find((entry) => entry.id === asset.id) ?? asset));
      }
      setNotice(`Updated ${selectedAssets.length} selected asset${selectedAssets.length === 1 ? "" : "s"}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bulk update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function assignSelected() {
    if (!selectedSectionId || !selectedAssets.length) return;
    setBusy(true);
    try {
      for (const asset of selectedAssets) await addAssetToSection(selectedSectionId, asset.id);
      setNotice(`Assigned ${selectedAssets.length} asset${selectedAssets.length === 1 ? "" : "s"} to section.`);
      await refreshAll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Assignment failed.");
    } finally {
      setBusy(false);
    }
  }

  async function removeSelectedFromSection() {
    if (!selectedSectionId || !selectedAssets.length) return;
    const ids = new Set(selectedAssets.map((asset) => asset.id));
    const entries = selectedSections
      .find((section) => section.id === selectedSectionId)
      ?.assets.filter((entry) => ids.has(entry.materialAssetId)) ?? [];
    setBusy(true);
    try {
      for (const entry of entries) await removeAssetFromSection(entry.id);
      setNotice(`Removed ${entries.length} assignment${entries.length === 1 ? "" : "s"}.`);
      await refreshAll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Remove assignment failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createTheme() {
    setBusy(true);
    try {
      const theme = await saveTheme({
        title: newThemeTitle || "Curated Theme",
        description: "Created from Asset Curator.",
        culturalContext: "Manual meme asset curation.",
        status: "draft",
      });
      setSelectedThemeId(theme.id);
      setNotice(`Created theme ${theme.title}.`);
      await refreshAll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Theme creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createSection() {
    if (!selectedThemeId || !newSectionName.trim()) return;
    setBusy(true);
    try {
      const section = await saveThemeSection({
        themeId: selectedThemeId,
        name: newSectionName,
        sectionType: newSectionType,
        maxAssetsPerBattle: 12,
        sortOrder: selectedSections.length,
      });
      setSelectedSectionId(section.id);
      setNotice(`Created section ${section.name}.`);
      await refreshAll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Section creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createCryptoTemplate() {
    setBusy(true);
    try {
      const created = await createCryptoCultureThemeTemplate(newThemeTitle || "Crypto Culture Theme");
      setSelectedThemeId(created.theme.id);
      setSelectedSectionId(created.sections[0]?.id ?? "");
      setNotice(`Created ${created.theme.title} with ${created.sections.length} sections.`);
      await refreshAll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Template creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function archiveSelected() {
    if (!selectedAssets.length || !window.confirm(`Archive ${selectedAssets.length} selected asset(s)?`)) return;
    setBusy(true);
    try {
      const updated = await Promise.all(selectedAssets.map((asset) =>
        updateMaterialAsset(asset.id, {
          gameplayStatus: "archive_only",
          licenseStatus: "archive_only",
          allowInCasual: false,
          allowInRanked: false,
          allowInWager: false,
        }),
      ));
      setAssets((current) => current.map((asset) => updated.find((entry) => entry.id === asset.id) ?? asset));
      setNotice("Selected assets archived.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Archive failed.");
    } finally {
      setBusy(false);
    }
  }

  async function duplicateMetadataToSelected() {
    if (!selected || selectedAssets.length < 2) return;
    const patch = duplicateCuratorMetadata(selected);
    setBusy(true);
    try {
      const updated = await Promise.all(selectedAssets.filter((asset) => asset.id !== selected.id).map((asset) => updateMaterialAsset(asset.id, patch)));
      setAssets((current) => current.map((asset) => updated.find((entry) => entry.id === asset.id) ?? asset));
      setNotice("Duplicated selected metadata.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Metadata duplicate failed.");
    } finally {
      setBusy(false);
    }
  }

  async function testSelectedAssets() {
    if (!selectedAssets.length) return;
    setBusy(true);
    try {
      const created = await createTemporaryThemeFromSelection(selectedAssets.map((asset) => asset.id));
      window.location.href = testCanvasUrl(created.theme.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create test pack.");
      setBusy(false);
    }
  }

  function setBulk<Key extends keyof BulkMetadataInput>(key: Key, value: BulkMetadataInput[Key]) {
    setBulkInput((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="mx-auto max-w-[1800px] px-4 pb-28 pt-7 sm:px-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Admin Curation Room</p>
          <h1 className="text-3xl font-black uppercase tracking-[0.12em] text-bone">Asset Curator Console</h1>
          <p className="mt-2 max-w-4xl text-sm text-muted">Manual upload, classification, theme assignment, and fast canvas testing for real meme materials.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>

      <p className="mb-4 rounded-xl border border-alert/40 bg-alert/10 p-3 text-xs uppercase tracking-[0.12em] text-alert">
        Uploaded assets may be used for local/dev/casual testing. Mark as production_safe only if rights are cleared. Ranked and wager use stay disabled unless explicitly allowed.
      </p>
      {error ? <p className="mb-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-xl border border-monitor/40 bg-monitor/10 p-3 text-xs uppercase tracking-[0.12em] text-monitor">{notice}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[310px_minmax(560px,1fr)_430px]">
        <Panel label="Upload / Intake" className="self-start xl:sticky xl:top-4">
          <label
            className="block cursor-pointer rounded-2xl border border-dashed border-alert/50 bg-alert/5 p-5 text-center transition hover:bg-alert/10"
            onDragOver={(event) => event.preventDefault()}
            onDrop={uploadFromDrop}
          >
            <span className="machine-label block text-alert">{busy ? "Processing..." : "Drop files here"}</span>
            <span className="mt-3 block text-xs uppercase tracking-[0.14em] text-muted">PNG / WebP / GIF / SVG / JPG reference</span>
            <input accept="image/png,image/webp,image/gif,image/svg+xml,image/jpeg" className="sr-only" multiple onChange={uploadFromInput} type="file" />
          </label>

          <div className="mt-5 space-y-2">
            <input className="machine-input px-3 py-2 text-xs" onChange={(event) => setSearch(event.target.value)} placeholder="Search name, tags, notes..." value={search} />
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => setRoleFilter(event.target.value as MemeticRole | "all")} value={roleFilter}>
              <option value="all">All roles</option>
              {MEMETIC_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => setGameplayFilter(event.target.value as GameplayStatus | "all")} value={gameplayFilter}>
              <option value="all">All gameplay</option>
              {GAMEPLAY_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => setSafetyFilter(event.target.value as AssetSafetyStatus | "all")} value={safetyFilter}>
              <option value="all">All safety</option>
              {ASSET_SAFETY_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => setLicenseFilter(event.target.value as AssetLicenseStatus | "all")} value={licenseFilter}>
              <option value="all">All licenses</option>
              {ASSET_LICENSE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => setAssignedFilter(event.target.value as AssignedFilter)} value={assignedFilter}>
              <option value="all">Assigned + unassigned</option>
              <option value="assigned">Assigned only</option>
              <option value="unassigned">Unassigned only</option>
            </select>
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => { setThemeFilter(event.target.value); setSectionFilter("all"); }} value={themeFilter}>
              <option value="all">All themes</option>
              {themes.map((theme) => <option key={theme.id} value={theme.id}>{theme.title}</option>)}
            </select>
            <select className="machine-input px-3 py-2 text-xs" onChange={(event) => setSectionFilter(event.target.value)} value={sectionFilter}>
              <option value="all">All sections</option>
              {filterSections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
            </select>
          </div>

          <div className="mt-5 grid gap-2">
            <ArcadeButton className="px-3 py-2" onClick={() => setSelectedIds(new Set(visible.map((asset) => asset.id)))} type="button" variant="secondary">
              Select All Filtered
            </ArcadeButton>
            <ArcadeButton className="px-3 py-2" onClick={() => setSelectedIds(new Set())} type="button" variant="quiet">
              Clear Selection
            </ArcadeButton>
          </div>
        </Panel>

        <Panel label={`Asset Review Grid // ${visible.length} visible`}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
            {visible.map((asset, index) => {
              const assignments = assignmentsByAsset.get(asset.id) ?? [];
              const feedbackTags = feedbackByAsset.get(asset.id) ?? [];
              const selectedCard = selectedIds.has(asset.id);
              return (
                <article className={`relative rounded-2xl border bg-theater p-2 transition ${selectedCard ? "border-alert shadow-[0_0_0_1px_#e6384f]" : "border-blood/35 hover:border-alert/60"}`} key={asset.id}>
                  <div className="absolute left-3 top-3 z-10 flex gap-2">
                    <input
                      checked={selectedCard}
                      className="size-4 accent-[#e6384f]"
                      onChange={(event) => toggleAsset(asset.id, index, event.nativeEvent instanceof MouseEvent ? event.nativeEvent.shiftKey : false)}
                      type="checkbox"
                    />
                    {newAssetIds.has(asset.id) ? <span className="rounded bg-monitor px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-theater">New</span> : null}
                  </div>
                  <button className="block w-full text-left" onClick={() => setSelectedId(asset.id)} type="button">
                    <img alt={asset.name} className="h-36 w-full rounded-xl border border-blood/25 bg-black/45 object-contain p-2" loading="lazy" src={asset.thumbnailUrl ?? asset.fileUrl} />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <h2 className="truncate text-xs font-bold uppercase tracking-[0.1em] text-bone">{asset.name}</h2>
                      <span className="rounded border border-alert/45 bg-alert/10 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.12em] text-alert">{rolePill(asset.memeticRole)}</span>
                    </div>
                  </button>
                  <div className="mt-2 flex flex-wrap gap-1 text-[8px] uppercase tracking-[0.09em]">
                    <span className="border border-blood/40 px-1 text-muted">{asset.gameplayStatus}</span>
                    <span className={asset.safetyStatus === "blocked" ? "border border-alert px-1 text-alert" : "border border-monitor/40 px-1 text-monitor"}>{asset.safetyStatus}</span>
                    <span className="border border-blood/40 px-1 text-muted">{asset.licenseStatus}</span>
                  </div>
                  <p className="mt-2 min-h-8 text-[10px] uppercase tracking-[0.1em] text-muted">
                    {assignments.length ? assignments.slice(0, 2).map((entry) => `${entry.themeTitle} / ${entry.sectionName}`).join(" // ") : "Unassigned"}
                  </p>
                  {feedbackTags.length ? <p className="mt-1 truncate text-[9px] uppercase tracking-[0.1em] text-monitor">{feedbackTags.join(", ")}</p> : null}
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {[
                      ["Useful", "useful"],
                      ["Boring", "boring"],
                      ["Redraw", "needs_redraw"],
                      ["Funny", "funny"],
                      ["Symbol", "strong_symbol"],
                    ].map(([label, tag]) => (
                      <button className="rounded border border-blood/35 px-2 py-1 text-[9px] uppercase tracking-[0.1em] text-muted hover:border-alert hover:text-alert" key={tag} onClick={() => quickFeedback(asset, tag)} type="button">
                        {label}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
          {!visible.length ? <p className="py-10 text-center text-sm uppercase tracking-[0.14em] text-muted">No assets match this filter stack.</p> : null}
        </Panel>

        <div className="space-y-4 self-start xl:sticky xl:top-4">
          <Panel label="Selected Asset">
            {selected ? (
              <div className="space-y-3">
                <img alt={selected.name} className="max-h-40 w-full rounded-xl border border-blood/35 bg-black/40 object-contain p-3" src={selected.thumbnailUrl ?? selected.fileUrl} />
                <input className="machine-input px-2 py-2 text-xs" value={selected.name} onChange={(event) => patchAsset(selected, { name: event.target.value })} />
                <textarea className="machine-input min-h-16 text-xs" placeholder="description" value={selected.description ?? ""} onChange={(event) => patchAsset(selected, { description: event.target.value || null })} />
                <div className="grid grid-cols-2 gap-2">
                  <select className="machine-input px-2 py-2 text-xs" value={selected.memeticRole ?? ""} onChange={(event) => patchAsset(selected, { memeticRole: event.target.value ? event.target.value as MemeticRole : null })}>
                    <option value="">memetic_role</option>
                    {MEMETIC_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                  <input className="machine-input px-2 py-2 text-xs" placeholder="memetic_subrole" value={selected.memeticSubrole ?? ""} onChange={(event) => patchAsset(selected, { memeticSubrole: event.target.value || null })} />
                  <select className="machine-input px-2 py-2 text-xs" value={selected.compositionRole ?? ""} onChange={(event) => patchAsset(selected, { compositionRole: event.target.value ? event.target.value as CompositionRole : null })}>
                    <option value="">composition_role</option>
                    {COMPOSITION_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                  <select className="machine-input px-2 py-2 text-xs" value={selected.recognitionLevel} onChange={(event) => patchAsset(selected, { recognitionLevel: event.target.value as RecognitionLevel })}>
                    {RECOGNITION_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
                  </select>
                </div>
                <input className="machine-input px-2 py-2 text-xs" placeholder="emotional_energy chips" value={chipString(selected.emotionalEnergy)} onChange={(event) => patchAsset(selected, { emotionalEnergy: parseChipInput(event.target.value) })} />
                <input className="machine-input px-2 py-2 text-xs" placeholder="cultural_domains chips" value={chipString(selected.culturalDomains)} onChange={(event) => patchAsset(selected, { culturalDomains: parseChipInput(event.target.value) })} />
                <input className="machine-input px-2 py-2 text-xs" placeholder="tags" value={chipString(selected.tags)} onChange={(event) => patchAsset(selected, { tags: parseChipInput(event.target.value) })} />
                <div className="grid grid-cols-3 gap-2">
                  <input className="machine-input px-2 py-2 text-xs" max={5} min={1} placeholder="remix 1-5" type="number" value={selected.remixabilityScore ?? ""} onChange={(event) => patchAsset(selected, { remixabilityScore: scoreValue(event.target.value) })} />
                  <input className="machine-input px-2 py-2 text-xs" max={5} min={1} placeholder="legible 1-5" type="number" value={selected.legibilityScore ?? ""} onChange={(event) => patchAsset(selected, { legibilityScore: scoreValue(event.target.value) })} />
                  <input className="machine-input px-2 py-2 text-xs" max={5} min={1} placeholder="humor 1-5" type="number" value={selected.humorPotentialScore ?? ""} onChange={(event) => patchAsset(selected, { humorPotentialScore: scoreValue(event.target.value) })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select className="machine-input px-2 py-2 text-xs" value={selected.gameplayStatus} onChange={(event) => patchAsset(selected, { gameplayStatus: event.target.value as GameplayStatus })}>
                    {GAMEPLAY_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                  <select className="machine-input px-2 py-2 text-xs" value={selected.licenseStatus} onChange={(event) => patchAsset(selected, { licenseStatus: event.target.value as AssetLicenseStatus })}>
                    {ASSET_LICENSE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                  <select className="machine-input px-2 py-2 text-xs" value={selected.safetyStatus} onChange={(event) => patchAsset(selected, { safetyStatus: event.target.value as AssetSafetyStatus })}>
                    {ASSET_SAFETY_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </div>
                <input className="machine-input px-2 py-2 text-xs" placeholder="source_url" value={selected.sourceUrl ?? ""} onChange={(event) => patchAsset(selected, { sourceUrl: event.target.value || null })} />
                <input className="machine-input px-2 py-2 text-xs" placeholder="attribution_text" value={selected.attributionText ?? ""} onChange={(event) => patchAsset(selected, { attributionText: event.target.value || null })} />
                <textarea className="machine-input min-h-16 text-xs" placeholder="curator_notes" value={selected.curatorNotes ?? ""} onChange={(event) => patchAsset(selected, { curatorNotes: event.target.value || null })} />
                <div className="grid grid-cols-3 gap-2">
                  {(["allowInCasual", "allowInRanked", "allowInWager"] as const).map((key) => (
                    <label className="rounded border border-blood/35 p-2 text-[9px] uppercase tracking-[0.1em] text-muted" key={key}>
                      <input checked={Boolean(selected[key])} className="mr-2 accent-[#e6384f]" onChange={(event) => patchAsset(selected, { [key]: event.target.checked })} type="checkbox" />
                      {key.replace("allowIn", "")}
                    </label>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <ArcadeButton className="px-2 py-2" onClick={() => quickStatus("useful")} type="button" variant="secondary">Mark Useful</ArcadeButton>
                  <ArcadeButton className="px-2 py-2" onClick={() => quickStatus("strong")} type="button" variant="secondary">Mark Strong</ArcadeButton>
                  <ArcadeButton className="px-2 py-2" onClick={() => quickStatus("boring")} type="button" variant="quiet">Boring</ArcadeButton>
                  <ArcadeButton className="px-2 py-2" onClick={() => quickStatus("needs_redraw")} type="button" variant="quiet">Needs Redraw</ArcadeButton>
                  <ArcadeButton className="px-2 py-2" onClick={() => quickStatus("archive_only")} type="button" variant="quiet">Archive Only</ArcadeButton>
                  <ArcadeButton className="px-2 py-2" onClick={() => quickStatus("blocked")} type="button" variant="quiet">Block</ArcadeButton>
                </div>
                <div className="grid gap-2">
                  <ArcadeButton className="px-2 py-2" disabled={selectedAssets.length < 2} onClick={duplicateMetadataToSelected} type="button" variant="secondary">Duplicate Metadata to Selected</ArcadeButton>
                  <a className="pixel-edge inline-flex items-center justify-center border border-blood bg-panel px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-bone" href={testCanvasUrl(undefined, [selected.id])}>Open in Test Canvas</a>
                </div>
              </div>
            ) : <p className="text-sm text-muted">Upload or select an asset.</p>}
          </Panel>

          <Panel label={`Bulk Edit // ${selectedAssets.length} selected`}>
            <div className="grid grid-cols-2 gap-2">
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setBulk("memeticRole", event.target.value as MemeticRole | "")} value={bulkInput.memeticRole ?? ""}>
                <option value="">role unchanged</option>
                {MEMETIC_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setBulk("compositionRole", event.target.value as CompositionRole | "")} value={bulkInput.compositionRole ?? ""}>
                <option value="">composition unchanged</option>
                {COMPOSITION_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setBulk("gameplayStatus", event.target.value as GameplayStatus | "")} value={bulkInput.gameplayStatus ?? ""}>
                <option value="">gameplay unchanged</option>
                {GAMEPLAY_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setBulk("licenseStatus", event.target.value as AssetLicenseStatus | "")} value={bulkInput.licenseStatus ?? ""}>
                <option value="">license unchanged</option>
                {ASSET_LICENSE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setBulk("safetyStatus", event.target.value as AssetSafetyStatus | "")} value={bulkInput.safetyStatus ?? ""}>
                <option value="">safety unchanged</option>
                {ASSET_SAFETY_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setBulk("allowInCasual", event.target.value === "keep" ? null : event.target.value === "true")} value={bulkInput.allowInCasual === null || bulkInput.allowInCasual === undefined ? "keep" : String(bulkInput.allowInCasual)}>
                <option value="keep">casual unchanged</option>
                <option value="true">casual true</option>
                <option value="false">casual false</option>
              </select>
              <input className="machine-input col-span-2 px-2 py-2 text-xs" placeholder={`append tags: ${CHIP_PLACEHOLDER}`} onChange={(event) => setBulk("tagsAppend", parseChipInput(event.target.value))} />
              <input className="machine-input col-span-2 px-2 py-2 text-xs" placeholder={`append emotional energy: ${CHIP_PLACEHOLDER}`} onChange={(event) => setBulk("emotionalEnergyAppend", parseChipInput(event.target.value))} />
              <input className="machine-input col-span-2 px-2 py-2 text-xs" placeholder={`append cultural domains: ${CHIP_PLACEHOLDER}`} onChange={(event) => setBulk("culturalDomainsAppend", parseChipInput(event.target.value))} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <ArcadeButton className="px-2 py-2" disabled={!selectedAssets.length || busy} onClick={applyBulk} type="button">Apply Bulk</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={!selectedAssets.length || busy} onClick={() => setBulkInput({ gameplayStatus: "useful" })} type="button" variant="secondary">Mark Useful</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={!selectedAssets.length || busy} onClick={() => setBulkInput({ safetyStatus: "review_required", licenseStatus: "review_required" })} type="button" variant="quiet">Review Required</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={!selectedAssets.length || busy} onClick={() => setBulkInput({ safetyStatus: "production_safe" })} type="button" variant="quiet">Production Safe</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={!selectedAssets.length || busy} onClick={() => setBulkInput({ gameplayStatus: "needs_redraw" })} type="button" variant="quiet">Needs Redraw</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={!selectedAssets.length || busy} onClick={archiveSelected} type="button" variant="quiet">Archive Selected</ArcadeButton>
            </div>
          </Panel>

          <Panel label="Theme Assignment">
            <select className="machine-input mb-2 px-2 py-2 text-xs" onChange={(event) => setSelectedThemeId(event.target.value)} value={selectedThemeId}>
              <option value="">Select theme</option>
              {themes.map((theme) => <option key={theme.id} value={theme.id}>{theme.title}</option>)}
            </select>
            <select className="machine-input mb-3 px-2 py-2 text-xs" onChange={(event) => setSelectedSectionId(event.target.value)} value={selectedSectionId}>
              <option value="">Select section</option>
              {selectedSections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <ArcadeButton className="px-2 py-2" disabled={!selectedSectionId || !selectedAssets.length || busy} onClick={assignSelected} type="button">Assign Selected</ArcadeButton>
              <ArcadeButton className="px-2 py-2" disabled={!selectedSectionId || !selectedAssets.length || busy} onClick={removeSelectedFromSection} type="button" variant="quiet">Remove Section</ArcadeButton>
            </div>
            <div className="mt-4 grid gap-2">
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setNewThemeTitle(event.target.value)} placeholder="New theme title" value={newThemeTitle} />
              <div className="grid grid-cols-2 gap-2">
                <ArcadeButton className="px-2 py-2" onClick={createTheme} type="button" variant="secondary">Create Theme</ArcadeButton>
                <ArcadeButton className="px-2 py-2" onClick={createCryptoTemplate} type="button" variant="secondary">Create Crypto Culture Theme</ArcadeButton>
              </div>
              <input className="machine-input px-2 py-2 text-xs" onChange={(event) => setNewSectionName(event.target.value)} placeholder="New section name" value={newSectionName} />
              <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setNewSectionType(event.target.value)} value={newSectionType}>
                <option value="face-organs">Reaction Faces</option>
                <option value="crypto-objects">Chain Symbols</option>
                <option value="office-objects">Market Objects</option>
                <option value="text-snippets">Caption Grafts</option>
                <option value="ui-elements">Interface Frames</option>
                <option value="effects">Effects</option>
                <option value="backgrounds">Backdrops</option>
              </select>
              <ArcadeButton className="px-2 py-2" disabled={!selectedThemeId} onClick={createSection} type="button" variant="secondary">Create Section</ArcadeButton>
            </div>
          </Panel>

          <Panel label="Theme Role Mix">
            <p className="mb-3 text-[10px] uppercase tracking-[0.12em] text-muted">{themeDisplayName(selectedTheme)}</p>
            <div className="grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-[0.1em] text-muted">
              {[
                ["Faces", roleMix.faces],
                ["Symbols", roleMix.symbols],
                ["Captions", roleMix.captions],
                ["Objects", roleMix.props],
                ["Frames", roleMix.frames],
                ["Effects", roleMix.effects],
                ["Backdrops", roleMix.backgrounds],
              ].map(([label, value]) => (
                <p className="rounded border border-blood/35 bg-theater p-2" key={label}>
                  {label}<br /><span className="text-lg text-bone">{value}</span>
                </p>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-alert/35 bg-alert/5 p-3">
              <p className="machine-label text-alert">Chemistry {chemistry.totalScore}/100 // {chemistryLabel(chemistry.totalScore, chemistry.safetyScore)}</p>
              <ul className="mt-2 space-y-1 text-[10px] uppercase tracking-[0.1em] text-muted">
                {warnings.slice(0, 5).map((warning) => <li key={warning}>{warning}</li>)}
                {!warnings.length ? <li className="text-monitor">Role mix looks usable.</li> : null}
              </ul>
            </div>
          </Panel>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-alert/35 bg-black/90 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
            {selectedAssets.length} selected // {themeAssets.length} assets in {selectedTheme?.title ?? "no theme"}
          </p>
          <div className="flex flex-wrap gap-2">
            <ArcadeButton className="px-3 py-2" disabled={!selectedAssets.length || busy} onClick={testSelectedAssets} type="button">
              Test Selected Assets
            </ArcadeButton>
            <a className="pixel-edge inline-flex items-center justify-center border border-blood bg-panel px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-bone" href={testCanvasUrl(selectedThemeId || undefined)}>
              Test Theme
            </a>
            <a className="pixel-edge inline-flex items-center justify-center border border-blood bg-panel px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-bone" href={soloBattleUrl(selectedThemeId || undefined)}>
              Launch Solo Battle
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
