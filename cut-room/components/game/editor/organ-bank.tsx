"use client";

import { type DragEvent, type FormEvent, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { type AssetCategory, type Kit, type KitAsset } from "@/lib/game/types";
import { assetBadge } from "@/lib/game/asset-safety";
import { AssetSafetyBadge } from "../asset-safety-badge";
import { useEditorStore } from "./editor-store";

const ASSET_DRAG_MIME = "application/meme-surgery-asset";

const labels: Record<AssetCategory, string> = {
  backgrounds: "Backdrops",
  "ui-elements": "Interface Organs",
  "crypto-objects": "Chain Symbols",
  "face-organs": "Meme Faces",
  "office-objects": "Market Objects",
  effects: "Contaminants",
  "text-snippets": "Caption Grafts",
  memes: "Memes",
};

function dragAsset(event: DragEvent<HTMLElement>, asset: KitAsset) {
  event.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(asset));
  event.dataTransfer.effectAllowed = "copy";
}

export function OrganBank({
  kit,
  onInspectAsset,
}: {
  kit: Kit;
  onInspectAsset?: (asset: KitAsset) => void;
}) {
  const addAsset = useEditorStore((state) => state.addAsset);
  const addText = useEditorStore((state) => state.addText);
  const applyOverlay = useEditorStore((state) => state.applyOverlay);
  const setBackdrop = useEditorStore((state) => state.setBackdrop);
  const [caption, setCaption] = useState("");

  function addCaption(event: FormEvent) {
    event.preventDefault();
    addText(caption);
    setCaption("");
  }

  return (
    <Panel label="ORGAN BANK">
      <p className="mb-4 text-[11px] uppercase leading-relaxed tracking-[0.14em] text-muted">
        Click to graft at center. Drag to place precisely.
      </p>
      <div className="max-h-[720px] space-y-5 overflow-y-auto pr-1">
        {Array.from(new Map(kit.assets.map((asset) => [
          asset.sectionName ?? labels[asset.category],
          {
            label: asset.sectionName ?? labels[asset.category],
            category: asset.category,
            assets: kit.assets.filter((candidate) =>
              asset.sectionName
                ? candidate.sectionName === asset.sectionName
                : candidate.category === asset.category && !candidate.sectionName,
            ),
          },
        ])).values()).map(({ label, category, assets }) => {
          if (!assets.length) return null;
          return (
            <section key={label}>
              <div className="mb-2 flex items-center justify-between">
                <p className="machine-label text-[9px]">{label}</p>
                <span className="text-[10px] text-muted">{String(assets.length).padStart(2, "0")}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {assets.map((asset) => (
                  <article
                    className={`${category === "text-snippets" ? "col-span-2" : ""} group border border-blood/40 bg-theater p-2 transition hover:border-alert ${
                      assetBadge(asset).label === "BLOCKED" ? "opacity-45" : ""
                    }`}
                    draggable={assetBadge(asset).label !== "BLOCKED"}
                    key={asset.id}
                    onDragStart={(event) => {
                      onInspectAsset?.(asset);
                      dragAsset(event, asset);
                    }}
                  >
                    <button
                      className="relative block w-full cursor-grab text-left active:cursor-grabbing"
                      disabled={assetBadge(asset).label === "BLOCKED"}
                      draggable={assetBadge(asset).label !== "BLOCKED"}
                      onClick={() => {
                        onInspectAsset?.(asset);
                        if (category === "backgrounds" && window.confirm("Set this organ as the backdrop? Cancel adds it as a normal layer.")) {
                          setBackdrop(asset);
                          return;
                        }
                        addAsset(asset);
                      }}
                      onDragStart={(event) => {
                        onInspectAsset?.(asset);
                        dragAsset(event, asset);
                      }}
                      type="button"
                    >
                      <img
                        alt={asset.name}
                        className={`${category === "text-snippets" ? "h-9" : "h-16"} mx-auto w-full object-contain`}
                        src={asset.assetUrl}
                      />
                      <span className="mt-2 block truncate text-[10px] uppercase tracking-[0.1em] text-bone">{asset.name}</span>
                      <span className="mt-1 flex items-center justify-between gap-1 text-[9px] uppercase tracking-[0.12em] text-muted">
                        <span>{labels[category]}</span>
                        <AssetSafetyBadge asset={asset} />
                      </span>
                      <span className="absolute inset-x-0 top-4 bg-alert px-1 py-1 text-center text-[9px] font-bold uppercase tracking-[0.14em] text-theater opacity-0 transition group-hover:opacity-100">
                        Click / Drag
                      </span>
                    </button>
                    {category === "backgrounds" ? (
                      <button className="mt-2 w-full border border-blood/45 py-1 text-[9px] uppercase tracking-[0.14em] text-muted transition hover:border-alert hover:text-bone disabled:opacity-40" disabled={assetBadge(asset).label === "BLOCKED"} onClick={() => {
                        onInspectAsset?.(asset);
                        setBackdrop(asset);
                      }} type="button">
                        Set Backdrop
                      </button>
                    ) : null}
                    {category === "effects" ? (
                      <button className="mt-2 w-full border border-blood/45 py-1 text-[9px] uppercase tracking-[0.14em] text-muted transition hover:border-alert hover:text-bone disabled:opacity-40" disabled={assetBadge(asset).label === "BLOCKED"} onClick={() => {
                        onInspectAsset?.(asset);
                        applyOverlay(asset);
                      }} type="button">
                        Apply Overlay
                      </button>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <form className="mt-5 border-t border-blood/30 pt-4" onSubmit={addCaption}>
        <label className="machine-label mb-2 block">Custom Caption Graft</label>
        <input className="machine-input mb-2 px-2 py-2 text-xs" maxLength={64} placeholder="Diagnosis..." value={caption} onChange={(event) => setCaption(event.target.value)} />
        <ArcadeButton className="w-full px-2 py-2" type="submit" variant="secondary">
          Graft Text
        </ArcadeButton>
      </form>
    </Panel>
  );
}
