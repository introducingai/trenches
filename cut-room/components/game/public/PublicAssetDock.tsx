"use client";

import { type DragEvent, type MouseEvent, useMemo, useState } from "react";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { BrushControls } from "@/components/public/brush-controls";
import { assetBadge } from "@/lib/game/asset-safety";
import { DEEP_FRY_PRESETS, deepFryCssFilter, type DeepFryLevel } from "@/lib/game/deep-fry";
import {
  chaosPickAssets,
  classifyDockAsset,
  filterDockAssets,
  PUBLIC_ASSET_DRAG_MIME,
  updateRecentAssetIds,
  type DockAsset,
  type DockTab,
} from "@/lib/game/public-asset-dock";
import type { Kit, KitAsset } from "@/lib/game/types";
import { useEditorStore } from "@/components/game/editor/editor-store";

const tabs: Array<{ id: DockTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "recent", label: "Recent" },
  { id: "memes", label: "Memes" },
  { id: "faces", label: "Faces / Emoji" },
  { id: "objects", label: "Objects" },
  { id: "captions", label: "Reactions" },
  { id: "backdrops", label: "Backgrounds" },
  { id: "effects", label: "Effects" },
];

const emojiCategories = {
  smileys: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😍", "🥰", "😘", "😎", "🤓", "🧐", "🤔", "🤨", "😐", "😑", "😶", "🙄", "😏", "😣", "😥", "😮", "🤐", "😯", "😪", "😫", "🥱", "😴", "😌", "🤤", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤥", "😬", "🤯", "🥳", "🥸", "😤", "😡", "🤬", "😈", "💀", "👻", "👽", "🤖", "💩"],
  people: ["👋", "🤚", "✋", "🖖", "👌", "🤌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "☝️", "👍", "👎", "✊", "👊", "👏", "🙌", "🫶", "🙏", "💪", "👀", "👁️", "🧠", "🫀", "🗣️", "👤", "👥", "🕺", "💃", "🧍", "🏃", "🧘", "🤦", "🤷"],
  animals: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐔", "🐧", "🐦", "🦄", "🐝", "🦋", "🐌", "🐞", "🐢", "🐍", "🦎", "🦖", "🐙", "🦀", "🐡", "🐬", "🦈"],
  food: ["🍏", "🍎", "🍌", "🍉", "🍇", "🍓", "🍒", "🍑", "🍍", "🥝", "🍅", "🥑", "🌶️", "🌽", "🍄", "🍞", "🧀", "🍔", "🍟", "🍕", "🌭", "🌮", "🍿", "🍩", "🍪", "🎂", "🍭", "☕", "🍺", "🍷"],
  activity: ["⚽", "🏀", "🏈", "⚾", "🎾", "🏐", "🎱", "🏓", "🥊", "🎯", "🛹", "🏆", "🥇", "🎮", "🕹️", "🎲", "🎰", "🎭", "🎨", "🎤", "🎧", "🎸", "🎺", "🎬"],
  travel: ["🚗", "🚕", "🚌", "🏎️", "🚓", "🚑", "🚒", "🚜", "🛵", "🚲", "✈️", "🚀", "🛸", "🚁", "⛵", "🚢", "🗽", "🗼", "🏰", "🏝️", "🌋", "🌍", "🌎", "🌏"],
  objects: ["⌚", "📱", "💻", "⌨️", "🖥️", "📷", "💡", "🔦", "🧯", "💸", "💵", "💰", "💎", "⚖️", "🔧", "🔨", "🪓", "🔪", "💣", "🔫", "🧲", "🧪", "💊", "🩻", "🚪", "🪑", "🛋️", "🛒", "🎁", "🎈"],
  symbols: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "❤️‍🔥", "💯", "💢", "💥", "💫", "💦", "💨", "🔥", "✨", "⭐", "⚡", "☀️", "🌈", "✅", "❌", "⚠️", "🚨", "♻️", "♾️", "🔞", "🔱"],
} as const;

type EmojiCategory = keyof typeof emojiCategories | "meme";

function twemojiUrl(emoji: string) {
  const code = Array.from(emoji)
    .map((character) => character.codePointAt(0)?.toString(16))
    .filter((code) => code !== "fe0f")
    .join("-");
  return `https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${code}.svg`;
}

function emojiAsset(emoji: string, kitId: string): DockAsset {
  const url = twemojiUrl(emoji);
  return {
    id: `twemoji-${Array.from(emoji).map((character) => character.codePointAt(0)?.toString(16)).join("-")}`,
    kitId,
    name: emoji,
    assetUrl: url,
    thumbnailUrl: url,
    kind: "sticker",
    category: "face-organs",
    sortOrder: 0,
    licenseStatus: "licensed",
    safetyStatus: "production_safe",
    sourceUrl: "https://github.com/twitter/twemoji",
    attributionText: "Twemoji graphics licensed under CC-BY 4.0",
    notes: null,
    allowInRanked: true,
    allowInWager: true,
    allowInPublicArchive: true,
    tags: ["emoji", emoji],
    friendlyCategory: "faces",
    friendlyLabel: "Emoji",
    searchableText: `emoji ${emoji}`,
  };
}

function dragAsset(event: DragEvent<HTMLElement>, asset: KitAsset) {
  event.dataTransfer.setData(PUBLIC_ASSET_DRAG_MIME, JSON.stringify(asset));
  event.dataTransfer.effectAllowed = "copy";
}

function pickRandom<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function AssetThumbnail({ asset }: { asset: KitAsset }) {
  const url = asset.thumbnailUrl ?? asset.assetUrl;
  if (!url) {
    return (
      <div className="flex h-24 w-full items-center justify-center rounded-xl border border-dashed border-alert/45 bg-alert/10 p-2 text-center text-[9px] uppercase tracking-[0.12em] text-alert">
        Broken Asset
      </div>
    );
  }
  return (
    <div
      aria-label={asset.name}
      className={`h-[80px] w-[80px] max-w-full overflow-hidden rounded-xl bg-black/25 bg-center bg-no-repeat transition duration-200 group-hover:scale-105 xl:aspect-square xl:h-auto xl:w-full ${asset.category === "backgrounds" ? "bg-cover" : "bg-contain"}`}
      role="img"
      style={{ backgroundImage: `url(${JSON.stringify(url).slice(1, -1)})` }}
    />
  );
}

export function PublicAssetDock({
  kit,
  adminMode = false,
  compact = false,
  usageCounts = {},
  onInspectAsset,
  deepFryLevel = 0,
  onDeepFryLevel,
  brushTools,
}: {
  kit: Kit;
  adminMode?: boolean;
  compact?: boolean;
  usageCounts?: Record<string, number>;
  onInspectAsset?: (asset: KitAsset) => void;
  deepFryLevel?: DeepFryLevel;
  onDeepFryLevel?: (level: DeepFryLevel) => void;
  brushTools?: {
    color: string;
    drawMode: boolean;
    onColor: (color: string) => void;
    onDrawMode: (active: boolean) => void;
    onSize: (size: number) => void;
    onUndo: () => void;
    size: number;
  };
}) {
  const addAsset = useEditorStore((state) => state.addAsset);
  const fillCanvas = useEditorStore((state) => state.fillCanvas);
  const setBackdrop = useEditorStore((state) => state.setBackdrop);
  const applyOverlay = useEditorStore((state) => state.applyOverlay);
  const addText = useEditorStore((state) => state.addText);
  const [activeTab, setActiveTab] = useState<DockTab>("all");
  const [query, setQuery] = useState("");
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [emojiCategory, setEmojiCategory] = useState<EmojiCategory>("smileys");
  const [brushOpen, setBrushOpen] = useState(false);
  const [placementSize, setPlacementSize] = useState<"normal" | "large" | "small">("normal");

  const assets = useMemo(() => kit.assets.map(classifyDockAsset), [kit.assets]);
  const visibleAssets = useMemo(
    () => filterDockAssets(assets, activeTab, query, recentIds),
    [activeTab, assets, query, recentIds],
  );

  function markRecent(asset: KitAsset) {
    setRecentIds((current) => updateRecentAssetIds(current, asset.id));
    onInspectAsset?.(asset);
  }

  function chooseTab(tab: DockTab) {
    setActiveTab(tab);
  }

  function graft(asset: DockAsset, event?: MouseEvent<HTMLButtonElement>, mode: "normal" | "backdrop" | "overlay" = "normal", size: "normal" | "large" | "small" = placementSize) {
    const scale = size === "large" ? 1.48 : event?.shiftKey || size === "small" ? 0.72 : event?.altKey ? 1.2 : 1;
    markRecent(asset);
    if (mode === "backdrop" || asset.friendlyCategory === "backdrops") setBackdrop(asset);
    else if (mode === "overlay") applyOverlay(asset);
    else addAsset(asset, undefined, { scale });
  }

  function randomFrom(tab: DockTab) {
    const pool = assets.filter((asset) => {
      const categoryMatch = tab === "objects"
        ? ["objects", "symbols", "ui"].includes(asset.friendlyCategory)
        : asset.friendlyCategory === tab;
      return categoryMatch && assetBadge(asset).label !== "BLOCKED";
    });
    const asset = pickRandom(pool);
    if (asset) graft(asset);
  }

  function chaosPick() {
    chaosPickAssets(assets.filter((asset) => assetBadge(asset).label !== "BLOCKED")).forEach((asset) => graft(asset));
  }

  return (
    <aside className={`asset-tray site-shell relative min-w-0 max-w-full overflow-hidden rounded-[26px] border border-white/10 bg-[#27251f]/95 p-3 shadow-[0_20px_60px_rgba(0,0,0,.35)]  ${
      compact ? "text-[11px]" : "xl:sticky xl:top-24"
    }`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-[0.14em] text-bone">Material bank</p>
        <div className="flex gap-2">
          <ArcadeButton className="px-3 py-2" onClick={() => addText("MAKE IT WORSE")} type="button" variant="quiet">+ Text</ArcadeButton>
          {brushTools ? <ArcadeButton className="px-3 py-2" onClick={() => setBrushOpen((current) => !current)} type="button" variant={brushOpen ? "secondary" : "quiet"}>+ Brush</ArcadeButton> : null}
        </div>
      </div>

      {brushTools ? (
        <BrushControls
          color={brushTools.color}
          drawMode={brushTools.drawMode}
          hideTrigger
          onColor={brushTools.onColor}
          onDrawMode={brushTools.onDrawMode}
          onFill={fillCanvas}
          onOpenChange={setBrushOpen}
          onSize={brushTools.onSize}
          onUndo={brushTools.onUndo}
          open={brushOpen}
          size={brushTools.size}
        />
      ) : null}

      {activeTab !== "effects" ? (
        <input
          className="machine-input mb-3 px-3 py-2 text-xs"
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search material bank"
          placeholder="Search the shared kit…"
          value={query}
        />
      ) : null}

      <div className="mb-3 flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            className={`shrink-0 min-h-11 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.id ? "border-[#eab183] bg-[#eab183] text-[#181715]" : "border-white/10 bg-white/[.03] text-white/55 hover:border-[#cb9973] hover:text-white"
            }`}
            key={tab.id}
            aria-pressed={activeTab === tab.id}
            onClick={() => chooseTab(tab.id)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mb-3 flex items-center gap-2 text-xs text-bone"><label htmlFor="material-size">Placement size</label><select id="material-size" className="machine-input min-h-11 flex-1" value={placementSize} onChange={(event) => setPlacementSize(event.target.value as typeof placementSize)}><option value="small">Small</option><option value="normal">Normal</option><option value="large">Large</option></select></div>
      <details className={`mb-3 hidden rounded-xl border border-white/10 px-3 py-2 xl:block ${activeTab === "effects" ? "xl:hidden" : ""}`}>
        <summary className="cursor-pointer text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Quick picks</summary>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button className="rounded-xl border border-blood/35 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-muted hover:border-alert hover:text-bone" onClick={() => randomFrom("faces")} type="button">Random Face</button>
        <button className="rounded-xl border border-blood/35 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-muted hover:border-alert hover:text-bone" onClick={() => randomFrom("captions")} type="button">Random Caption</button>
        <button className="rounded-xl border border-blood/35 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-muted hover:border-alert hover:text-bone" onClick={() => randomFrom("objects")} type="button">Random Object</button>
        <button className="rounded-xl border border-alert/50 bg-alert/10 px-2 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-alert hover:bg-alert hover:text-theater" onClick={chaosPick} type="button">Chaos Pick</button>
      </div>
      </details>

      {activeTab === "faces" ? (
        <div className="mb-3 min-w-0 max-w-full">
          <div className="emoji-category-rail mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {(["smileys", "people", "animals", "food", "activity", "travel", "objects", "symbols", "meme"] as EmojiCategory[]).map((category) => (
              <button className={`shrink-0 rounded-full border px-2.5 py-1.5 text-[9px] font-black uppercase ${emojiCategory === category ? "border-[#cb9973] bg-[#cb9973] text-white" : "border-white/10 text-white/55"}`} key={category} onClick={() => setEmojiCategory(category)} type="button">
                {category === "meme" ? "Meme faces" : category}
              </button>
            ))}
          </div>
          {emojiCategory !== "meme" ? <p className="mb-2 text-[9px] uppercase tracking-[.12em] text-white/40">Twemoji · tap to add</p> : null}
        </div>
      ) : null}

      <div className="asset-content-rail min-w-0 max-w-full max-h-[540px] overflow-y-auto">
        {activeTab === "effects" ? (
          <section className="rounded-[20px] border border-[#cb9973]/30 bg-[#cb9973]/[.06] p-3">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[.15em] text-[#eab183]">Deep Fry Lab</p>
                <p className="mt-1 text-[10px] leading-relaxed text-white/45">Non-destructive while editing. The selected look is baked into exports and submissions.</p>
              </div>
              <span aria-hidden="true" className="text-2xl">🍳</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEEP_FRY_PRESETS.map((preset) => (
                <button
                  aria-pressed={deepFryLevel === preset.level}
                  className={`overflow-hidden rounded-[15px] border p-2 text-left transition active:scale-[.98] ${deepFryLevel === preset.level ? "border-[#eab183] bg-[#eab183]/10 text-[#eab183]" : "border-white/10 bg-black/15 text-white/65 hover:border-[#cb9973]"}`}
                  key={preset.level}
                  onClick={() => onDeepFryLevel?.(preset.level)}
                  type="button"
                >
                  <span className="mb-2 block h-8 rounded-lg bg-gradient-to-r from-cyan-300 via-yellow-300 to-red-500" style={{ filter: deepFryCssFilter(preset.level) }} />
                  <span className="block text-[10px] font-black uppercase tracking-[.1em]">{preset.label}</span>
                  <span className="mt-0.5 block text-[9px] text-white/35">{preset.description}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[9px] uppercase tracking-[.12em] text-white/35">Nuclear previews live damage; export adds dense grain, crushed ink and bleached highlights.</p>
          </section>
        ) : activeTab === "faces" && emojiCategory !== "meme" && !query.trim() ? (
          <div className="emoji-grid grid grid-cols-6 gap-2 sm:grid-cols-8 xl:grid-cols-5 2xl:grid-cols-6">
            {emojiCategories[emojiCategory].map((emoji) => {
              const asset = emojiAsset(emoji, kit.id);
              return <button aria-label={`Add ${emoji}`} className="aspect-square min-w-0 rounded-xl border border-white/10 bg-[#f4efe3] p-2 transition hover:border-[#cb9973] active:scale-95" key={asset.id} onClick={(event) => graft(asset, event)} type="button"><img alt="" className="h-full w-full object-contain" loading="lazy" src={asset.assetUrl} /></button>;
            })}
          </div>
        ) : visibleAssets.length ? (
          <div className={`flex min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 xl:grid xl:overflow-visible xl:pb-0 ${compact ? "xl:grid-cols-4" : "xl:grid-cols-2 2xl:grid-cols-3"}`}>
            {activeTab === "backdrops" ? (
              <article className="group relative w-[92px] min-w-[92px] flex-none overflow-hidden rounded-[16px] border border-white/10 bg-white/[.03] p-1.5 transition hover:-translate-y-0.5 hover:border-[#cb9973] xl:w-auto xl:min-w-0">
                <button className="block w-full text-left" onClick={() => fillCanvas("#ffffff")} title="Use blank white background" type="button">
                  <span className="grid h-[80px] w-[80px] max-w-full place-items-center rounded-xl border border-dashed border-black/20 bg-white text-[9px] font-black uppercase tracking-[.1em] text-black/45 xl:aspect-square xl:h-auto xl:w-full">Blank</span>
                  <span className="mt-1.5 block truncate text-[8px] font-bold tracking-[0.02em] text-bone/70 xl:text-[9px]">Blank Canvas</span>
                </button>
              </article>
            ) : null}
            {visibleAssets.map((asset) => {
              const blocked = assetBadge(asset).label === "BLOCKED";
              return (
                <article className={`group relative w-[92px] min-w-[92px] flex-none overflow-hidden rounded-[16px] border border-white/10 bg-white/[.03] p-1.5 transition hover:-translate-y-0.5 hover:border-[#cb9973] hover:bg-[#cb9973]/5 xl:w-auto xl:min-w-0 ${blocked ? "opacity-40" : ""}`} key={asset.id}>
                  <button
                    className="block min-w-0 w-full overflow-hidden text-left"
                    disabled={blocked}
                    draggable={!blocked}
                    onClick={(event) => graft(asset, event)}
                    onDragStart={(event) => {
                      markRecent(asset);
                      dragAsset(event, asset);
                    }}
                    title={asset.name}
                    type="button"
                  >
                    <AssetThumbnail asset={asset} />
                    <span className="mt-1.5 block truncate text-[8px] font-bold tracking-[0.02em] text-bone/70 xl:text-[9px]">{asset.name}</span>
                  </button>
                  <div className="mt-2 flex gap-1">
                    {asset.friendlyCategory === "backdrops" ? (
                      <button className="flex-1 rounded-lg border border-blood/35 py-1 text-[9px] uppercase text-muted hover:border-alert hover:text-bone" disabled={blocked} onClick={() => graft(asset, undefined, "backdrop")} type="button">Set BG</button>
                    ) : null}
                    {asset.friendlyCategory === "effects" ? (
                      <button className="flex-1 rounded-lg border border-blood/35 py-1 text-[9px] uppercase text-muted hover:border-alert hover:text-bone" disabled={blocked} onClick={() => graft(asset, undefined, "overlay")} type="button">Overlay</button>
                    ) : null}
                  </div>
                  {adminMode ? (
                    <p className="mt-2 text-[9px] uppercase tracking-[0.1em] text-muted">
                      {asset.licenseStatus} / {asset.safetyStatus} / used {usageCounts[asset.id] ?? 0}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-blood/35 p-6 text-center text-xs uppercase tracking-[0.16em] text-muted">
            No matching material. Try All or another search.
          </div>
        )}
      </div>
    </aside>
  );
}
