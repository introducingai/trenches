"use client";

import { useMemo, useState } from "react";
import {
  ASSET_CATEGORIES,
  ASSET_LICENSE_STATUSES,
  ASSET_SAFETY_STATUSES,
  type AssetCategory,
  type AssetLicenseStatus,
  type AssetSafetyStatus,
  type Kit,
} from "@/lib/game/types";
import { isProductionSafeAsset, kitSafetyWarning } from "@/lib/game/asset-safety";
import { AssetSafetyBadge } from "./asset-safety-badge";

const labels: Record<AssetCategory, string> = {
  backgrounds: "Backdrops",
  "ui-elements": "Interface Organs",
  "crypto-objects": "Chain Organs",
  "face-organs": "Face Organs",
  "office-objects": "Office Organs",
  effects: "Contaminants",
  "text-snippets": "Caption Grafts",
  memes: "Memes",
};

function readable(value: string) {
  return value.replaceAll("_", " ");
}

export function KitDetailPreview({
  kit,
  compact = false,
  onSelectPrompt,
  defaultProductionSafe = false,
  showArchiveToggle = false,
}: {
  kit: Kit;
  compact?: boolean;
  onSelectPrompt?: (prompt: string) => void;
  defaultProductionSafe?: boolean;
  showArchiveToggle?: boolean;
}) {
  const [showArchiveAssets, setShowArchiveAssets] = useState(!defaultProductionSafe);
  const [category, setCategory] = useState<AssetCategory | "all">("all");
  const [licenseStatus, setLicenseStatus] = useState<AssetLicenseStatus | "all">("all");
  const [safetyStatus, setSafetyStatus] = useState<AssetSafetyStatus | "all">("all");
  const [tag, setTag] = useState("all");
  const warning = kitSafetyWarning(kit);
  const tags = useMemo(
    () => Array.from(new Set(kit.assets.flatMap((asset) => asset.tags))).sort(),
    [kit.assets],
  );
  const visibleAssets = kit.assets.filter(
    (asset) =>
      (showArchiveAssets || isProductionSafeAsset(asset)) &&
      (category === "all" || asset.category === category) &&
      (licenseStatus === "all" || asset.licenseStatus === licenseStatus) &&
      (safetyStatus === "all" || asset.safetyStatus === safetyStatus) &&
      (tag === "all" || asset.tags.includes(tag)),
  );

  return (
    <div>
      <div className="mb-5">
        <h3 className="text-base font-bold uppercase tracking-[0.18em] text-bone">{kit.name}</h3>
        {!compact ? <p className="mt-2 text-sm leading-relaxed text-muted">{kit.description}</p> : null}
        {!compact && kit.visualStyle ? <p className="mt-2 text-[10px] uppercase tracking-[0.13em] text-muted">Style // {kit.visualStyle}</p> : null}
      </div>
      {!compact && warning ? (
        <p className="mb-4 border border-gold/50 bg-gold/10 p-3 text-xs uppercase leading-relaxed tracking-[0.12em] text-gold">
          Material warning // {warning}
        </p>
      ) : null}
      {!compact ? (
        <div className="mb-5 space-y-3 border border-blood/35 bg-theater/60 p-3">
          {showArchiveToggle ? (
            <label className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.13em] text-muted">
              <span>Dev / Admin // Show archive assets</span>
              <input
                checked={showArchiveAssets}
                className="size-4 accent-[#cb9973]"
                onChange={(event) => setShowArchiveAssets(event.target.checked)}
                type="checkbox"
              />
            </label>
          ) : null}
          <div className="grid gap-2 sm:grid-cols-2">
            <select aria-label="Filter material category" className="machine-input px-2 py-2 text-[11px]" onChange={(event) => setCategory(event.target.value as AssetCategory | "all")} value={category}>
              <option value="all">All categories</option>
              {ASSET_CATEGORIES.map((entry) => <option key={entry} value={entry}>{labels[entry]}</option>)}
            </select>
            <select aria-label="Filter license status" className="machine-input px-2 py-2 text-[11px]" onChange={(event) => setLicenseStatus(event.target.value as AssetLicenseStatus | "all")} value={licenseStatus}>
              <option value="all">All licenses</option>
              {ASSET_LICENSE_STATUSES.map((entry) => <option key={entry} value={entry}>{readable(entry)}</option>)}
            </select>
            <select aria-label="Filter safety status" className="machine-input px-2 py-2 text-[11px]" onChange={(event) => setSafetyStatus(event.target.value as AssetSafetyStatus | "all")} value={safetyStatus}>
              <option value="all">All safety states</option>
              {ASSET_SAFETY_STATUSES.map((entry) => <option key={entry} value={entry}>{readable(entry)}</option>)}
            </select>
            <select aria-label="Filter material tags" className="machine-input px-2 py-2 text-[11px]" onChange={(event) => setTag(event.target.value)} value={tag}>
              <option value="all">All tags</option>
              {tags.map((entry) => <option key={entry} value={entry}>#{entry}</option>)}
            </select>
          </div>
          {defaultProductionSafe && !showArchiveAssets ? (
            <p className="text-[10px] uppercase tracking-[0.13em] text-monitor">Production-safe materials only.</p>
          ) : null}
        </div>
      ) : null}
      <div className={compact ? "space-y-4" : "space-y-6"}>
        {ASSET_CATEGORIES.map((assetCategory) => {
          const assets = visibleAssets.filter((asset) => asset.category === assetCategory);
          if (!assets.length) return null;
          return (
            <section key={assetCategory}>
              <div className="mb-2 flex items-center justify-between">
                <p className="machine-label text-[10px]">{labels[assetCategory]}</p>
                <span className="text-[10px] text-muted">{String(assets.length).padStart(2, "0")}</span>
              </div>
              <div className={`grid gap-2 ${compact ? "grid-cols-5" : "grid-cols-3 sm:grid-cols-5"}`}>
                {assets.map((asset) => (
                  <div
                    className={`group relative flex flex-col justify-center border border-blood/35 bg-theater p-2 ${
                      assetCategory === "text-snippets" ? "col-span-3 sm:col-span-5" : "aspect-square"
                    }`}
                    key={asset.id}
                    title={asset.name}
                  >
                    <div className="absolute right-1 top-1 z-10"><AssetSafetyBadge asset={asset} /></div>
                    <img
                      alt={asset.name}
                      className={`mx-auto max-w-full object-contain transition group-hover:scale-105 ${
                        assetCategory === "text-snippets" ? "h-10" : "max-h-full"
                      }`}
                      src={asset.assetUrl}
                    />
                    {!compact ? (
                      <span className="mt-2 truncate text-[9px] uppercase tracking-[0.08em] text-muted">{asset.name}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
        {!visibleAssets.length ? (
          <p className="border border-dashed border-blood/35 p-4 text-xs uppercase tracking-[0.14em] text-muted">
            No assets match these material filters.
          </p>
        ) : null}
      </div>
      {!compact ? (
        <div className="mt-7 border-t border-blood/30 pt-5">
          <p className="machine-label mb-3">Prompt Bank</p>
          <div className="space-y-2">
            {kit.prompts.map((prompt) => (
              <button
                className="block w-full border border-blood/35 bg-theater p-3 text-left text-xs leading-relaxed text-muted transition hover:border-alert hover:text-bone"
                key={prompt}
                onClick={() => onSelectPrompt?.(prompt)}
                type="button"
              >
                {prompt}
              </button>
            ))}
          </div>
          <p className="machine-label mb-3 mt-6">Mutation Pool</p>
          <div className="flex flex-wrap gap-2">
            {kit.mutationRules.map((rule) => (
              <span className="border border-alert/35 bg-alert/5 px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-alert" key={rule}>
                {rule}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function KitPreview({ kit, compact = false }: { kit: Kit; compact?: boolean }) {
  return <KitDetailPreview compact={compact} kit={kit} />;
}
