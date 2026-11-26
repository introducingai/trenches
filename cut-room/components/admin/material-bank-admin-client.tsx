"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { ensureGuestUser } from "@/lib/game/guest";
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
  type MemeticRole,
  type RecognitionLevel,
} from "@/lib/game/types";
import { backendLabel } from "@/lib/game/service";
import { getMaterialAssets, updateMaterialAsset, uploadMaterialFiles } from "@/lib/game/material-bank";
import { roleBadgeLabel } from "@/lib/game/asset-taxonomy";

function tags(value: string) {
  return value.split(",").map((tag) => tag.trim()).filter(Boolean);
}

export function MaterialBankAdminClient() {
  const [assets, setAssets] = useState<MaterialAsset[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [license, setLicense] = useState<AssetLicenseStatus | "all">("all");
  const [safety, setSafety] = useState<AssetSafetyStatus | "all">("all");
  const [format, setFormat] = useState("all");
  const [usage, setUsage] = useState<"all" | "casual" | "ranked" | "wager">("all");
  const [memeticRole, setMemeticRole] = useState<MemeticRole | "all">("all");
  const [compositionRole, setCompositionRole] = useState<CompositionRole | "all">("all");
  const [recognitionLevel, setRecognitionLevel] = useState<RecognitionLevel | "all">("all");
  const [gameplayStatus, setGameplayStatus] = useState<GameplayStatus | "all">("all");
  const [culturalDomain, setCulturalDomain] = useState("all");
  const [emotionalEnergy, setEmotionalEnergy] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = assets.find((asset) => asset.id === selectedId) ?? assets[0];

  async function refresh() {
    setAssets(await getMaterialAssets());
  }

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refresh().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load material bank."));
  }, []);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    setBusy(true);
    setError(null);
    try {
      await uploadMaterialFiles(files);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function patch(asset: MaterialAsset, update: Partial<MaterialAsset>) {
    const saved = await updateMaterialAsset(asset.id, update);
    setAssets((current) => current.map((item) => item.id === asset.id ? saved : item));
  }

  const formats = useMemo(() => Array.from(new Set(assets.map((asset) => asset.dominantFormat ?? asset.fileType))).sort(), [assets]);
  const culturalDomains = useMemo(() => Array.from(new Set(assets.flatMap((asset) => asset.culturalDomains))).sort(), [assets]);
  const emotionalEnergies = useMemo(() => Array.from(new Set(assets.flatMap((asset) => asset.emotionalEnergy))).sort(), [assets]);
  const visible = assets.filter((asset) =>
    (search === "" || `${asset.name} ${asset.tags.join(" ")} ${asset.notes ?? ""} ${asset.curatorNotes ?? ""} ${asset.emotionalEnergy.join(" ")} ${asset.culturalDomains.join(" ")} ${asset.memeticRole ?? ""} ${asset.compositionRole ?? ""}`.toLowerCase().includes(search.toLowerCase())) &&
    (license === "all" || asset.licenseStatus === license) &&
    (safety === "all" || asset.safetyStatus === safety) &&
    (format === "all" || asset.dominantFormat === format || asset.fileType === format) &&
    (memeticRole === "all" || asset.memeticRole === memeticRole) &&
    (compositionRole === "all" || asset.compositionRole === compositionRole) &&
    (recognitionLevel === "all" || asset.recognitionLevel === recognitionLevel) &&
    (gameplayStatus === "all" || asset.gameplayStatus === gameplayStatus) &&
    (culturalDomain === "all" || asset.culturalDomains.includes(culturalDomain)) &&
    (emotionalEnergy === "all" || asset.emotionalEnergy.includes(emotionalEnergy)) &&
    (usage === "all" ||
      (usage === "casual" && asset.allowInCasual) ||
      (usage === "ranked" && asset.allowInRanked) ||
      (usage === "wager" && asset.allowInWager)),
  );

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="machine-label mb-2 text-alert">Admin Upload Bay</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Material Bank</h1>
          <p className="mt-2 text-sm text-muted">Upload PNG, SVG, WebP, and GIF materials before assigning them to Themes.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
        <Panel label="Asset Intake">
          <label className="block border border-dashed border-alert/45 bg-alert/5 p-5 text-center">
            <span className="machine-label block text-alert">{busy ? "Uploading..." : "Upload Materials"}</span>
            <span className="mt-2 block text-xs uppercase tracking-[0.14em] text-muted">PNG / SVG / WebP / GIF</span>
            <input accept="image/png,image/svg+xml,image/webp,image/gif" className="sr-only" multiple onChange={upload} type="file" />
          </label>
          <div className="my-5 grid gap-2 md:grid-cols-5 xl:grid-cols-10">
            <input className="machine-input px-2 py-2 text-xs md:col-span-1" onChange={(event) => setSearch(event.target.value)} placeholder="Search tag/name..." value={search} />
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setLicense(event.target.value as AssetLicenseStatus | "all")} value={license}>
              <option value="all">All licenses</option>
              {ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setSafety(event.target.value as AssetSafetyStatus | "all")} value={safety}>
              <option value="all">All safety</option>
              {ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setFormat(event.target.value)} value={format}>
              <option value="all">All formats</option>
              {formats.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setUsage(event.target.value as typeof usage)} value={usage}>
              <option value="all">All usage</option>
              <option value="casual">Casual allowed</option>
              <option value="ranked">Ranked allowed</option>
              <option value="wager">Wager allowed</option>
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setMemeticRole(event.target.value as MemeticRole | "all")} value={memeticRole}>
              <option value="all">All roles</option>
              {MEMETIC_ROLES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setCompositionRole(event.target.value as CompositionRole | "all")} value={compositionRole}>
              <option value="all">All composition</option>
              {COMPOSITION_ROLES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setRecognitionLevel(event.target.value as RecognitionLevel | "all")} value={recognitionLevel}>
              <option value="all">All recognition</option>
              {RECOGNITION_LEVELS.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setGameplayStatus(event.target.value as GameplayStatus | "all")} value={gameplayStatus}>
              <option value="all">All gameplay</option>
              {GAMEPLAY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setCulturalDomain(event.target.value)} value={culturalDomain}>
              <option value="all">All domains</option>
              {culturalDomains.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
            <select className="machine-input px-2 py-2 text-xs" onChange={(event) => setEmotionalEnergy(event.target.value)} value={emotionalEnergy}>
              <option value="all">All energy</option>
              {emotionalEnergies.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
            {visible.map((asset) => (
              <button
                className={`border bg-theater p-2 text-left transition hover:border-alert ${selected?.id === asset.id ? "border-alert" : "border-blood/35"}`}
                key={asset.id}
                onClick={() => setSelectedId(asset.id)}
                type="button"
              >
                <img alt={asset.name} className="h-24 w-full object-contain" src={asset.thumbnailUrl ?? asset.fileUrl} />
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="block truncate text-[10px] uppercase tracking-[0.12em] text-bone">{asset.name}</span>
                  <span className="border border-alert/45 bg-alert/10 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.11em] text-alert">{roleBadgeLabel(asset.memeticRole)}</span>
                </span>
                <span className="text-[9px] uppercase tracking-[0.12em] text-muted">{asset.fileType} {asset.width && asset.height ? `// ${asset.width}x${asset.height}` : ""}</span>
                <span className="mt-2 flex flex-wrap gap-1 text-[8px] uppercase tracking-[0.1em]">
                  <span className="border border-blood/40 px-1 text-muted">{asset.licenseStatus}</span>
                  <span className={asset.safetyStatus === "blocked" ? "border border-alert px-1 text-alert" : "border border-monitor/45 px-1 text-monitor"}>{asset.safetyStatus}</span>
                </span>
              </button>
            ))}
          </div>
        </Panel>
        <Panel label="Metadata Editor" className="self-start lg:sticky lg:top-5">
          {selected ? (
            <div className="space-y-3">
              <img alt={selected.name} className="max-h-44 w-full border border-blood/35 bg-theater object-contain p-3" src={selected.thumbnailUrl ?? selected.fileUrl} />
              <input className="machine-input px-2 py-2 text-xs" value={selected.name} onChange={(event) => patch(selected, { name: event.target.value })} />
              <input className="machine-input px-2 py-2 text-xs" placeholder="tags, comma, separated" value={selected.tags.join(", ")} onChange={(event) => patch(selected, { tags: tags(event.target.value) })} />
              <input className="machine-input px-2 py-2 text-xs" placeholder="dominant format" value={selected.dominantFormat ?? ""} onChange={(event) => patch(selected, { dominantFormat: event.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <select className="machine-input px-2 py-2 text-xs" value={selected.licenseStatus} onChange={(event) => patch(selected, { licenseStatus: event.target.value as AssetLicenseStatus })}>
                  {ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
                <select className="machine-input px-2 py-2 text-xs" value={selected.safetyStatus} onChange={(event) => patch(selected, { safetyStatus: event.target.value as AssetSafetyStatus })}>
                  {ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-blood/30 pt-3">
                <select className="machine-input px-2 py-2 text-xs" value={selected.memeticRole ?? ""} onChange={(event) => patch(selected, { memeticRole: event.target.value ? event.target.value as MemeticRole : null })}>
                  <option value="">memetic_role</option>
                  {MEMETIC_ROLES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
                <input className="machine-input px-2 py-2 text-xs" placeholder="memetic_subrole" value={selected.memeticSubrole ?? ""} onChange={(event) => patch(selected, { memeticSubrole: event.target.value || null })} />
                <select className="machine-input px-2 py-2 text-xs" value={selected.compositionRole ?? ""} onChange={(event) => patch(selected, { compositionRole: event.target.value ? event.target.value as CompositionRole : null })}>
                  <option value="">composition_role</option>
                  {COMPOSITION_ROLES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
                <select className="machine-input px-2 py-2 text-xs" value={selected.recognitionLevel} onChange={(event) => patch(selected, { recognitionLevel: event.target.value as RecognitionLevel })}>
                  {RECOGNITION_LEVELS.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
                <select className="machine-input px-2 py-2 text-xs" value={selected.gameplayStatus} onChange={(event) => patch(selected, { gameplayStatus: event.target.value as GameplayStatus })}>
                  {GAMEPLAY_STATUSES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
                </select>
                <input className="machine-input px-2 py-2 text-xs" placeholder="emotional_energy chips" value={selected.emotionalEnergy.join(", ")} onChange={(event) => patch(selected, { emotionalEnergy: tags(event.target.value) })} />
                <input className="machine-input px-2 py-2 text-xs" placeholder="cultural_domains chips" value={selected.culturalDomains.join(", ")} onChange={(event) => patch(selected, { culturalDomains: tags(event.target.value) })} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[9px] uppercase tracking-[0.12em] text-muted">
                  Remix
                  <input className="machine-input mt-1 px-2 py-2 text-xs" max={5} min={1} type="number" value={selected.remixabilityScore ?? ""} onChange={(event) => patch(selected, { remixabilityScore: event.target.value ? Number(event.target.value) : null })} />
                </label>
                <label className="text-[9px] uppercase tracking-[0.12em] text-muted">
                  Legible
                  <input className="machine-input mt-1 px-2 py-2 text-xs" max={5} min={1} type="number" value={selected.legibilityScore ?? ""} onChange={(event) => patch(selected, { legibilityScore: event.target.value ? Number(event.target.value) : null })} />
                </label>
                <label className="text-[9px] uppercase tracking-[0.12em] text-muted">
                  Humor
                  <input className="machine-input mt-1 px-2 py-2 text-xs" max={5} min={1} type="number" value={selected.humorPotentialScore ?? ""} onChange={(event) => patch(selected, { humorPotentialScore: event.target.value ? Number(event.target.value) : null })} />
                </label>
              </div>
              {(["allowInCasual", "allowInRanked", "allowInWager"] as const).map((key) => (
                <label className="flex items-center justify-between border border-blood/35 p-2 text-xs uppercase tracking-[0.13em] text-muted" key={key}>
                  {key}
                  <input checked={Boolean(selected[key])} className="size-4 accent-[#e6384f]" onChange={(event) => patch(selected, { [key]: event.target.checked })} type="checkbox" />
                </label>
              ))}
              <input className="machine-input px-2 py-2 text-xs" placeholder="source_url" value={selected.sourceUrl ?? ""} onChange={(event) => patch(selected, { sourceUrl: event.target.value })} />
              <input className="machine-input px-2 py-2 text-xs" placeholder="attribution_text" value={selected.attributionText ?? ""} onChange={(event) => patch(selected, { attributionText: event.target.value })} />
              <textarea className="machine-input min-h-24 text-xs" placeholder="notes" value={selected.notes ?? ""} onChange={(event) => patch(selected, { notes: event.target.value })} />
              <textarea className="machine-input min-h-24 text-xs" placeholder="curator_notes" value={selected.curatorNotes ?? ""} onChange={(event) => patch(selected, { curatorNotes: event.target.value })} />
            </div>
          ) : (
            <p className="text-sm text-muted">Upload or select an asset.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
