import type { KitAsset } from "./types";

export type DockTab = "all" | "memes" | "faces" | "captions" | "symbols" | "objects" | "effects" | "backdrops" | "ui" | "recent" | "random";

export type DockAsset = KitAsset & {
  friendlyCategory: DockTab;
  friendlyLabel: string;
  searchableText: string;
};

export const PUBLIC_ASSET_DRAG_MIME = "application/meme-surgery-asset";
export const RECENT_ASSET_LIMIT = 10;

export function friendlyCategory(asset: KitAsset): { id: DockTab; label: string } {
  const type = `${asset.sectionSlug ?? ""} ${asset.sectionName ?? ""} ${asset.dominantFormat ?? ""} ${asset.category}`.toLowerCase();
  if (asset.category === "memes" || /founder-elected|meme-cutout/.test(type)) return { id: "memes", label: "Memes" };
  if (asset.category === "backgrounds" || /background|backdrop/.test(type)) return { id: "backdrops", label: "Backdrops" };
  if (asset.category === "face-organs" || /meme_faces|face|character|wojak|goblin/.test(type)) return { id: "faces", label: "Faces" };
  if (asset.category === "text-snippets" || /caption_grafts|text_snippets|caption|text/.test(type)) return { id: "captions", label: "Captions" };
  if (asset.category === "crypto-objects" || /chain_symbols|crypto_objects|chain|crypto|coin|chart|symbol/.test(type)) return { id: "symbols", label: "Symbols" };
  if (asset.category === "effects" || /contaminant|effect|overlay|smoke|scanline/.test(type)) return { id: "effects", label: "Effects" };
  if (asset.category === "ui-elements" || /interface_organs|interface|ui/.test(type)) return { id: "ui", label: "UI" };
  if (/market_objects|office_objects|objects/.test(type)) return { id: "objects", label: "Objects" };
  return { id: "objects", label: "Objects" };
}

export function classifyDockAsset(asset: KitAsset): DockAsset {
  const category = friendlyCategory(asset);
  return {
    ...asset,
    friendlyCategory: category.id,
    friendlyLabel: category.label,
    searchableText: [
      asset.name,
      asset.sectionName,
      asset.sectionSlug,
      asset.dominantFormat,
      asset.category,
      ...asset.tags,
    ].filter(Boolean).join(" ").toLowerCase(),
  };
}

export function filterDockAssets(assets: DockAsset[], activeTab: DockTab, query: string, recentIds: string[]) {
  const normalized = query.trim().toLowerCase();
  const randomIds = activeTab === "random" ? new Set(randomDockAssets(assets, 12, () => 0.42).map((asset) => asset.id)) : null;
  const matches = assets.filter((asset) => {
    const categoryMatch = activeTab === "objects"
      ? ["objects", "symbols", "ui"].includes(asset.friendlyCategory)
      : asset.friendlyCategory === activeTab;
    const tabMatch =
      activeTab === "all" ||
      (activeTab === "recent"
        ? recentIds.includes(asset.id)
        : activeTab === "random"
          ? randomIds?.has(asset.id)
          : categoryMatch);
    const searchMatch = !normalized || normalized.split(/\s+/).every((word) => asset.searchableText.includes(word));
    return tabMatch && searchMatch;
  });
  return activeTab === "recent" ? matches.sort((a,b) => recentIds.indexOf(a.id) - recentIds.indexOf(b.id)) : matches;
}

export function updateRecentAssetIds(current: string[], assetId: string, limit = RECENT_ASSET_LIMIT) {
  return [assetId, ...current.filter((id) => id !== assetId)].slice(0, limit);
}

export function randomDockAssets(assets: DockAsset[], count: number, random = Math.random) {
  const remaining = [...assets];
  const selected: DockAsset[] = [];
  while (remaining.length && selected.length < count) {
    const index = Math.min(remaining.length - 1, Math.floor(random() * remaining.length));
    selected.push(remaining.splice(index, 1)[0]);
  }
  return selected;
}

export function chaosPickAssets(assets: DockAsset[], random = Math.random) {
  const categories: DockTab[] = ["memes", "faces", "captions", "symbols", "objects", "effects", "ui"];
  const pools = categories
    .map((category) => assets.filter((asset) => asset.friendlyCategory === category))
    .filter((pool) => pool.length);
  const selected: DockAsset[] = [];
  const remaining = [...pools];
  while (remaining.length && selected.length < 3) {
    const poolIndex = Math.min(remaining.length - 1, Math.floor(random() * remaining.length));
    const pool = remaining.splice(poolIndex, 1)[0];
    const assetIndex = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    selected.push(pool[assetIndex]);
  }
  return selected;
}
