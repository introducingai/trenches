"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { normalizeAssetTaxonomy } from "./asset-taxonomy";
import { DEMO_KIT, LOCAL_DEMO_KITS } from "./demo";
import {
  ASSET_CATEGORIES,
  type AssetCategory,
  type BattlePack,
  type BattlePackAsset,
  type CreateBattleInput,
  type Kit,
  type KitAsset,
  type MaterialAsset,
  type Theme,
  type ThemeManifest,
  type ThemeSection,
  type ThemeSectionAsset,
} from "./types";

const MATERIAL_ASSETS_KEY = "meme-surgery:material-assets-v1";
const THEMES_KEY = "meme-surgery:themes-v1";
const SECTION_ASSETS_KEY = "meme-surgery:theme-section-assets-v1";
const BATTLE_PACKS_KEY = "meme-surgery:battle-packs-v1";
const BATTLE_PACK_ASSETS_KEY = "meme-surgery:battle-pack-assets-v1";
export const MATERIAL_BUCKET = "meme-surgery-assets";

export type BattlePackGenerationMode = "all" | "random_seeded" | "curator_selected" | "manual" | "engine_suggested";
export type BattlePackEntryMode = "casual" | "ranked" | "wager";
export type GenerateBattlePackInput = {
  battleId: string | null;
  themeId: string;
  mode?: BattlePackGenerationMode;
  entryMode?: BattlePackEntryMode;
  seed?: string;
};

type LocalMaterialDb = {
  assets: MaterialAsset[];
  themes: Theme[];
  sections: ThemeSection[];
  sectionAssets: ThemeSectionAsset[];
  packs: BattlePack[];
  packAssets: BattlePackAsset[];
};

type Row = Record<string, any>;

const SECTION_CATEGORY: Record<string, AssetCategory> = {
  backdrops: "backgrounds",
  backgrounds: "backgrounds",
  interface_organs: "ui-elements",
  "ui-elements": "ui-elements",
  ui: "ui-elements",
  chain_organs: "crypto-objects",
  chain_symbols: "crypto-objects",
  "crypto-objects": "crypto-objects",
  face_organs: "face-organs",
  meme_faces: "face-organs",
  characters: "face-organs",
  "face-organs": "face-organs",
  office_organs: "office-objects",
  market_objects: "office-objects",
  objects: "office-objects",
  "office-objects": "office-objects",
  contaminants: "effects",
  effects: "effects",
  caption_grafts: "text-snippets",
  "text-snippets": "text-snippets",
};

function now() {
  return new Date().toISOString();
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function normalizeSectionCategory(sectionType: string): AssetCategory {
  return SECTION_CATEGORY[sectionType] ?? (ASSET_CATEGORIES.includes(sectionType as AssetCategory) ? sectionType as AssetCategory : "ui-elements");
}

function dataUrlForFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error ?? new Error("Could not read file.")));
    reader.readAsDataURL(file);
  });
}

function dimensionsForUrl(url: string) {
  return new Promise<{ width: number | null; height: number | null }>((resolve) => {
    if (url.startsWith("data:image/svg") || url.endsWith(".svg")) {
      resolve({ width: null, height: null });
      return;
    }
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({ width: null, height: null });
    image.src = url;
  });
}

function fileTypeForUpload(file: File) {
  const lower = file.name.toLowerCase();
  if (file.type) return file.type;
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

function materialFromKitAsset(asset: KitAsset): MaterialAsset {
  return normalizeAssetTaxonomy({
    id: asset.id,
    name: asset.name,
    description: asset.description ?? null,
    fileUrl: asset.assetUrl,
    storagePath: asset.storagePath ?? null,
    thumbnailUrl: asset.thumbnailUrl ?? asset.assetUrl,
    fileType: asset.fileType ?? (asset.assetUrl.endsWith(".svg") ? "image/svg+xml" : "image/png"),
    width: asset.width ?? null,
    height: asset.height ?? null,
    hasTransparency: asset.hasTransparency ?? true,
    dominantFormat: asset.dominantFormat ?? asset.category,
    tags: asset.tags,
    licenseStatus: asset.licenseStatus,
    safetyStatus: asset.safetyStatus,
    allowInCasual: true,
    allowInRanked: asset.allowInRanked,
    allowInWager: asset.allowInWager,
    sourceUrl: asset.sourceUrl,
    attributionText: asset.attributionText,
    notes: asset.notes,
    memeticRole: asset.memeticRole ?? null,
    memeticSubrole: asset.memeticSubrole ?? null,
    emotionalEnergy: asset.emotionalEnergy ?? [],
    culturalDomains: asset.culturalDomains ?? [],
    compositionRole: asset.compositionRole ?? null,
    recognitionLevel: asset.recognitionLevel ?? "unknown",
    remixabilityScore: asset.remixabilityScore ?? null,
    legibilityScore: asset.legibilityScore ?? null,
    humorPotentialScore: asset.humorPotentialScore ?? null,
    gameplayStatus: asset.gameplayStatus ?? "untested",
    curatorNotes: asset.curatorNotes ?? null,
    uploadedBy: null,
    createdAt: now(),
    updatedAt: now(),
  });
}

function demoTheme(): LocalMaterialDb {
  const createdAt = now();
  const assets = DEMO_KIT.assets.map(materialFromKitAsset);
  const theme: Theme = {
    id: DEMO_KIT.id,
    title: DEMO_KIT.name,
    slug: DEMO_KIT.slug,
    description: DEMO_KIT.description,
    culturalContext: "Windows 95 nostalgia, printer failure, and crypto dashboard warnings.",
    status: "published",
    promptBank: DEMO_KIT.prompts,
    mutationRules: DEMO_KIT.mutationRules,
    createdAt,
    updatedAt: createdAt,
  };
  const sections: ThemeSection[] = ASSET_CATEGORIES.map((category, index) => ({
    id: `${DEMO_KIT.id}-${category}`,
    themeId: theme.id,
    name: category.replaceAll("-", " "),
    slug: category,
    description: null,
    sectionType: category,
    minAssetsPerBattle: category === "backgrounds" ? 1 : 0,
    maxAssetsPerBattle: category === "backgrounds" ? 1 : 12,
    required: category === "backgrounds",
    sortOrder: index,
  }));
  const sectionAssets = DEMO_KIT.assets.map((asset, index) => {
    const section = sections.find((candidate) => normalizeSectionCategory(candidate.sectionType) === asset.category) ?? sections[0];
    return {
      id: `${section.id}-${asset.id}`,
      themeSectionId: section.id,
      materialAssetId: asset.id,
      weight: 1,
      enabled: true,
      notes: null,
      asset: assets.find((candidate) => candidate.id === asset.id),
      sortOrder: index,
    } as ThemeSectionAsset;
  });
  return { assets, themes: [theme], sections, sectionAssets, packs: [], packAssets: [] };
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    window.localStorage.removeItem(key);
    return fallback;
  }
}

function readLocalDb(): LocalMaterialDb {
  const seed = demoTheme();
  const storedAssets = readJson<MaterialAsset[]>(MATERIAL_ASSETS_KEY, []);
  const storedThemes = readJson<Array<Theme & { sections?: ThemeSection[] }>>(THEMES_KEY, []);
  const storedSectionAssets = readJson<ThemeSectionAsset[]>(SECTION_ASSETS_KEY, []);
  const storedPacks = readJson<BattlePack[]>(BATTLE_PACKS_KEY, []);
  const storedPackAssets = readJson<BattlePackAsset[]>(BATTLE_PACK_ASSETS_KEY, []);
  const sections = storedThemes.flatMap((theme) => theme.sections ?? []);
  const themes = storedThemes.map(({ sections: _sections, ...theme }) => ({
    ...theme,
    promptBank: theme.promptBank ?? [],
    mutationRules: theme.mutationRules ?? [],
  }));
  const assetIds = new Set(storedAssets.map((asset) => asset.id));
  const themeIds = new Set(themes.map((theme) => theme.id));
  const sectionIds = new Set(sections.map((section) => section.id));
  return {
    assets: [...seed.assets.filter((asset) => !assetIds.has(asset.id)), ...storedAssets],
    themes: [...seed.themes.filter((theme) => !themeIds.has(theme.id)), ...themes],
    sections: [...seed.sections.filter((section) => !sectionIds.has(section.id)), ...sections],
    sectionAssets: [...seed.sectionAssets, ...storedSectionAssets],
    packs: storedPacks,
    packAssets: storedPackAssets,
  };
}

function writeLocalDb(db: LocalMaterialDb) {
  const seedIds = new Set(demoTheme().assets.map((asset) => asset.id));
  const seedThemeIds = new Set(demoTheme().themes.map((theme) => theme.id));
  window.localStorage.setItem(MATERIAL_ASSETS_KEY, JSON.stringify(db.assets.filter((asset) => !seedIds.has(asset.id))));
  window.localStorage.setItem(
    THEMES_KEY,
    JSON.stringify(
      db.themes
        .filter((theme) => !seedThemeIds.has(theme.id))
        .map((theme) => ({ ...theme, sections: db.sections.filter((section) => section.themeId === theme.id) })),
    ),
  );
  window.localStorage.setItem(
    SECTION_ASSETS_KEY,
    JSON.stringify(db.sectionAssets.filter((entry) => !String(entry.id).includes(DEMO_KIT.id))),
  );
  window.localStorage.setItem(BATTLE_PACKS_KEY, JSON.stringify(db.packs));
  window.localStorage.setItem(BATTLE_PACK_ASSETS_KEY, JSON.stringify(db.packAssets));
}

function mapMaterialAsset(row: Row): MaterialAsset {
  return normalizeAssetTaxonomy({
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    fileUrl: row.file_url,
    storagePath: row.storage_path ?? null,
    thumbnailUrl: row.thumbnail_url ?? row.file_url,
    fileType: row.file_type,
    width: row.width ?? null,
    height: row.height ?? null,
    hasTransparency: row.has_transparency ?? false,
    dominantFormat: row.dominant_format ?? null,
    tags: row.tags ?? [],
    licenseStatus: row.license_status ?? "review_required",
    safetyStatus: row.safety_status ?? "review_required",
    allowInCasual: row.allow_in_casual ?? true,
    allowInRanked: row.allow_in_ranked ?? false,
    allowInWager: row.allow_in_wager ?? false,
    sourceUrl: row.source_url ?? null,
    attributionText: row.attribution_text ?? null,
    notes: row.notes ?? null,
    memeticRole: row.memetic_role ?? null,
    memeticSubrole: row.memetic_subrole ?? null,
    emotionalEnergy: row.emotional_energy ?? [],
    culturalDomains: row.cultural_domains ?? [],
    compositionRole: row.composition_role ?? null,
    recognitionLevel: row.recognition_level ?? "unknown",
    remixabilityScore: row.remixability_score ?? null,
    legibilityScore: row.legibility_score ?? null,
    humorPotentialScore: row.humor_potential_score ?? null,
    gameplayStatus: row.gameplay_status ?? "untested",
    curatorNotes: row.curator_notes ?? null,
    uploadedBy: row.uploaded_by ?? null,
    elo: row.elo === null || row.elo === undefined ? 1200 : Number(row.elo),
    battlesSeen: row.battles_seen ?? 0,
    pickRate: row.pick_rate === null || row.pick_rate === undefined ? null : Number(row.pick_rate),
    survivalRate: row.survival_rate === null || row.survival_rate === undefined ? null : Number(row.survival_rate),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

function materialAssetToRow(asset: Partial<MaterialAsset>) {
  return {
    name: asset.name,
    description: asset.description,
    file_url: asset.fileUrl,
    storage_path: asset.storagePath,
    thumbnail_url: asset.thumbnailUrl,
    file_type: asset.fileType,
    width: asset.width,
    height: asset.height,
    has_transparency: asset.hasTransparency,
    dominant_format: asset.dominantFormat,
    tags: asset.tags,
    license_status: asset.licenseStatus,
    safety_status: asset.safetyStatus,
    allow_in_casual: asset.allowInCasual,
    allow_in_ranked: asset.allowInRanked,
    allow_in_wager: asset.allowInWager,
    source_url: asset.sourceUrl,
    attribution_text: asset.attributionText,
    notes: asset.notes,
    memetic_role: asset.memeticRole,
    memetic_subrole: asset.memeticSubrole,
    emotional_energy: asset.emotionalEnergy,
    cultural_domains: asset.culturalDomains,
    composition_role: asset.compositionRole,
    recognition_level: asset.recognitionLevel,
    remixability_score: asset.remixabilityScore,
    legibility_score: asset.legibilityScore,
    humor_potential_score: asset.humorPotentialScore,
    gameplay_status: asset.gameplayStatus,
    curator_notes: asset.curatorNotes,
    uploaded_by: asset.uploadedBy,
    updated_at: now(),
  };
}

function mapTheme(row: Row): Theme {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description ?? null,
    culturalContext: row.cultural_context ?? null,
    status: row.status ?? "draft",
    promptBank: row.prompt_bank ?? [],
    mutationRules: row.mutation_rules ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function themeToRow(theme: Partial<Theme>) {
  return {
    title: theme.title,
    slug: theme.slug,
    description: theme.description,
    cultural_context: theme.culturalContext,
    status: theme.status,
    prompt_bank: theme.promptBank,
    mutation_rules: theme.mutationRules,
    updated_at: now(),
  };
}

function mapSection(row: Row): ThemeSection {
  return {
    id: row.id,
    themeId: row.theme_id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    sectionType: row.section_type,
    minAssetsPerBattle: row.min_assets_per_battle ?? 0,
    maxAssetsPerBattle: row.max_assets_per_battle ?? 12,
    required: row.required ?? false,
    sortOrder: row.sort_order ?? 0,
  };
}

function sectionToRow(section: Partial<ThemeSection>) {
  return {
    theme_id: section.themeId,
    name: section.name,
    slug: section.slug,
    description: section.description,
    section_type: section.sectionType,
    min_assets_per_battle: section.minAssetsPerBattle,
    max_assets_per_battle: section.maxAssetsPerBattle,
    required: section.required,
    sort_order: section.sortOrder,
  };
}

function mapSectionAsset(row: Row): ThemeSectionAsset {
  return {
    id: row.id,
    themeSectionId: row.theme_section_id,
    materialAssetId: row.material_asset_id,
    weight: row.weight ?? 1,
    enabled: row.enabled ?? true,
    notes: row.notes ?? null,
    asset: row.material_assets ? mapMaterialAsset(row.material_assets) : undefined,
  };
}

function kitAssetFromMaterial(asset: MaterialAsset, section?: ThemeSection, sortOrder = 0): KitAsset {
  const category = normalizeSectionCategory(section?.sectionType ?? asset.dominantFormat ?? "ui-elements");
  return {
    id: asset.id,
    kitId: section?.themeId ?? "material-bank",
    name: asset.name,
    description: asset.description,
    assetUrl: asset.fileUrl,
    fileUrl: asset.fileUrl,
    storagePath: asset.storagePath,
    thumbnailUrl: asset.thumbnailUrl,
    fileType: asset.fileType,
    width: asset.width,
    height: asset.height,
    hasTransparency: asset.hasTransparency,
    dominantFormat: asset.dominantFormat,
    kind: category === "backgrounds" ? "background" : "sticker",
    category,
    sectionId: section?.id ?? null,
    sectionName: section?.name ?? null,
    sectionSlug: section?.slug ?? null,
    sortOrder,
    licenseStatus: asset.licenseStatus,
    safetyStatus: asset.safetyStatus,
    sourceUrl: asset.sourceUrl,
    attributionText: asset.attributionText,
    notes: asset.notes,
    allowInRanked: asset.allowInRanked,
    allowInWager: asset.allowInWager,
    allowInPublicArchive: true,
    tags: asset.tags,
    memeticRole: asset.memeticRole,
    memeticSubrole: asset.memeticSubrole,
    emotionalEnergy: asset.emotionalEnergy,
    culturalDomains: asset.culturalDomains,
    compositionRole: asset.compositionRole,
    recognitionLevel: asset.recognitionLevel,
    remixabilityScore: asset.remixabilityScore,
    legibilityScore: asset.legibilityScore,
    humorPotentialScore: asset.humorPotentialScore,
    gameplayStatus: asset.gameplayStatus,
    curatorNotes: asset.curatorNotes,
  };
}

export function themeManifestToKit(manifest: ThemeManifest, assetsOverride?: BattlePackAsset[]): Kit {
  const assets = assetsOverride
    ? assetsOverride.map((entry, index) => {
        const section = manifest.sections.find((candidate) => candidate.id === entry.themeSectionId);
        return kitAssetFromMaterial(entry.asset!, section, index);
      })
    : manifest.sections.flatMap((section) =>
        section.assets
          .filter((entry) => entry.enabled && entry.asset)
          .map((entry, index) => kitAssetFromMaterial(entry.asset!, section, index)),
      );
  return {
    id: manifest.theme.id,
    slug: manifest.theme.slug,
    name: manifest.theme.title,
    description: manifest.theme.description ?? "",
    visualStyle: manifest.theme.culturalContext,
    licenseType: "material_bank",
    publicationStatus: manifest.theme.status,
    prompts: manifest.theme.promptBank.length ? manifest.theme.promptBank : LOCAL_DEMO_KITS.find((kit) => kit.slug === manifest.theme.slug)?.prompts ?? DEMO_KIT.prompts,
    mutationRules: manifest.theme.mutationRules.length ? manifest.theme.mutationRules : LOCAL_DEMO_KITS.find((kit) => kit.slug === manifest.theme.slug)?.mutationRules ?? DEMO_KIT.mutationRules,
    assets,
    sourceType: assetsOverride ? "battle-pack" : "theme",
    themeId: manifest.theme.id,
  };
}

export async function getMaterialAssets() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return readLocalDb().assets;
  const { data, error } = await supabase.from("material_assets").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapMaterialAsset);
}

export async function uploadMaterialFiles(files: File[]) {
  const supabase = getSupabaseBrowserClient();
  const created: MaterialAsset[] = [];
  for (const file of files) {
    const fileType = fileTypeForUpload(file);
    if (!["image/png", "image/svg+xml", "image/webp", "image/gif", "image/jpeg"].includes(fileType)) {
      throw new Error("Only PNG, SVG, WebP, GIF, and JPG files are accepted.");
    }
    const baseAsset = {
      name: file.name.replace(/\.[^.]+$/, "").replaceAll(/[-_]+/g, " "),
      description: null,
      fileType,
      tags: [],
      licenseStatus: "review_required" as const,
      safetyStatus: "review_required" as const,
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
      sourceUrl: null,
      attributionText: null,
      notes: null,
      memeticRole: null,
      memeticSubrole: null,
      emotionalEnergy: [],
      culturalDomains: [],
      compositionRole: null,
      recognitionLevel: "unknown" as const,
      remixabilityScore: null,
      legibilityScore: null,
      humorPotentialScore: null,
      gameplayStatus: "untested" as const,
      curatorNotes: null,
      uploadedBy: null,
    };
    if (!supabase) {
      const fileUrl = await dataUrlForFile(file);
      const dimensions = await dimensionsForUrl(fileUrl);
      created.push(normalizeAssetTaxonomy({
        id: crypto.randomUUID(),
        ...baseAsset,
        fileUrl,
        storagePath: null,
        thumbnailUrl: fileUrl,
        width: dimensions.width,
        height: dimensions.height,
        hasTransparency: fileType !== "image/jpeg",
        dominantFormat: file.name.split(".").pop()?.toLowerCase() ?? null,
        createdAt: now(),
        updatedAt: now(),
      }));
      continue;
    }
    const storagePath = `${crypto.randomUUID()}-${slugify(file.name) || "asset"}`;
    const upload = await supabase.storage.from(MATERIAL_BUCKET).upload(storagePath, file, { contentType: fileType });
    if (upload.error) throw new Error(upload.error.message);
    const fileUrl = supabase.storage.from(MATERIAL_BUCKET).getPublicUrl(storagePath).data.publicUrl;
    const dimensions = await dimensionsForUrl(fileUrl);
    const inserted = await supabase
      .from("material_assets")
      .insert(materialAssetToRow({
        ...baseAsset,
        fileUrl,
        storagePath,
        thumbnailUrl: fileUrl,
        width: dimensions.width,
        height: dimensions.height,
        hasTransparency: fileType !== "image/jpeg",
        dominantFormat: file.name.split(".").pop()?.toLowerCase() ?? null,
      }))
      .select("*")
      .single();
    if (inserted.error || !inserted.data) throw new Error(inserted.error?.message ?? "Upload metadata save failed.");
    created.push(mapMaterialAsset(inserted.data));
  }
  if (!supabase) {
    const db = readLocalDb();
    db.assets.unshift(...created);
    writeLocalDb(db);
  }
  return created;
}

export async function updateMaterialAsset(assetId: string, patch: Partial<MaterialAsset>) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    db.assets = db.assets.map((asset) => asset.id === assetId ? { ...asset, ...patch, updatedAt: now() } : asset);
    writeLocalDb(db);
    return db.assets.find((asset) => asset.id === assetId)!;
  }
  const { data, error } = await supabase
    .from("material_assets")
    .update(materialAssetToRow(patch))
    .eq("id", assetId)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Asset update failed.");
  return mapMaterialAsset(data);
}

export async function createMaterialAssetFromReference(input: Omit<
  MaterialAsset,
  | "id"
  | "storagePath"
  | "width"
  | "height"
  | "hasTransparency"
  | "uploadedBy"
  | "createdAt"
  | "updatedAt"
  | "memeticRole"
  | "memeticSubrole"
  | "emotionalEnergy"
  | "culturalDomains"
  | "compositionRole"
  | "recognitionLevel"
  | "remixabilityScore"
  | "legibilityScore"
  | "humorPotentialScore"
  | "gameplayStatus"
  | "curatorNotes"
> & {
  storagePath?: string | null;
  width?: number | null;
  height?: number | null;
  hasTransparency?: boolean;
  uploadedBy?: string | null;
  memeticRole?: MaterialAsset["memeticRole"];
  memeticSubrole?: string | null;
  emotionalEnergy?: string[];
  culturalDomains?: string[];
  compositionRole?: MaterialAsset["compositionRole"];
  recognitionLevel?: MaterialAsset["recognitionLevel"];
  remixabilityScore?: number | null;
  legibilityScore?: number | null;
  humorPotentialScore?: number | null;
  gameplayStatus?: MaterialAsset["gameplayStatus"];
  curatorNotes?: string | null;
}) {
  const dimensions = input.width && input.height
    ? { width: input.width, height: input.height }
    : await dimensionsForUrl(input.fileUrl);
  const asset: MaterialAsset = normalizeAssetTaxonomy({
    id: crypto.randomUUID(),
    name: input.name,
    description: input.description ?? null,
    fileUrl: input.fileUrl,
    storagePath: input.storagePath ?? null,
    thumbnailUrl: input.thumbnailUrl ?? input.fileUrl,
    fileType: input.fileType,
    width: dimensions.width,
    height: dimensions.height,
    hasTransparency: input.hasTransparency ?? !input.fileType.includes("jpeg"),
    dominantFormat: input.dominantFormat ?? null,
    tags: input.tags ?? [],
    licenseStatus: input.licenseStatus,
    safetyStatus: input.safetyStatus,
    allowInCasual: input.allowInCasual,
    allowInRanked: input.allowInRanked,
    allowInWager: input.allowInWager,
    sourceUrl: input.sourceUrl ?? null,
    attributionText: input.attributionText ?? null,
    notes: input.notes ?? null,
    memeticRole: input.memeticRole ?? null,
    memeticSubrole: input.memeticSubrole ?? null,
    emotionalEnergy: input.emotionalEnergy ?? [],
    culturalDomains: input.culturalDomains ?? [],
    compositionRole: input.compositionRole ?? null,
    recognitionLevel: input.recognitionLevel ?? "unknown",
    remixabilityScore: input.remixabilityScore ?? null,
    legibilityScore: input.legibilityScore ?? null,
    humorPotentialScore: input.humorPotentialScore ?? null,
    gameplayStatus: input.gameplayStatus ?? "untested",
    curatorNotes: input.curatorNotes ?? null,
    uploadedBy: input.uploadedBy ?? null,
    createdAt: now(),
    updatedAt: now(),
  });
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    db.assets.unshift(asset);
    writeLocalDb(db);
    return asset;
  }
  const { data, error } = await supabase
    .from("material_assets")
    .insert({ id: asset.id, ...materialAssetToRow(asset), created_at: asset.createdAt })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Reference material save failed.");
  return mapMaterialAsset(data);
}

export async function getThemes({ publishedOnly = false } = {}) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const themes = readLocalDb().themes;
    return publishedOnly ? themes.filter((theme) => theme.status === "published") : themes;
  }
  let query = supabase.from("themes").select("*").order("updated_at", { ascending: false });
  if (publishedOnly) query = query.eq("status", "published");
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapTheme);
}

export async function saveTheme(input: Partial<Theme> & { title: string; slug?: string }) {
  const supabase = getSupabaseBrowserClient();
  const theme: Theme = {
    id: input.id ?? crypto.randomUUID(),
    title: input.title,
    slug: input.slug ? slugify(input.slug) : slugify(input.title),
    description: input.description ?? null,
    culturalContext: input.culturalContext ?? null,
    status: input.status ?? "draft",
    promptBank: input.promptBank ?? [],
    mutationRules: input.mutationRules ?? [],
    createdAt: input.createdAt ?? now(),
    updatedAt: now(),
  };
  if (!supabase) {
    const db = readLocalDb();
    db.themes = db.themes.filter((candidate) => candidate.id !== theme.id);
    db.themes.unshift(theme);
    writeLocalDb(db);
    return theme;
  }
  const { data, error } = await supabase
    .from("themes")
    .upsert({ id: theme.id, ...themeToRow(theme), created_at: theme.createdAt }, { onConflict: "id" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Theme save failed.");
  await supabase.from("kits").upsert({
    id: theme.id,
    slug: theme.slug,
    name: theme.title,
    description: theme.description ?? "",
    visual_style: theme.culturalContext,
    license_type: "material_bank",
    publication_status: theme.status,
    prompt_bank: theme.promptBank.length ? theme.promptBank : DEMO_KIT.prompts,
    mutation_rules: theme.mutationRules.length ? theme.mutationRules : DEMO_KIT.mutationRules,
  }, { onConflict: "id" });
  return mapTheme(data);
}

export async function getThemeManifest(themeId: string): Promise<ThemeManifest | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const theme = db.themes.find((candidate) => candidate.id === themeId || candidate.slug === themeId);
    if (!theme) return null;
    return {
      theme,
      sections: db.sections
        .filter((section) => section.themeId === theme.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((section) => ({
          ...section,
          assets: db.sectionAssets
            .filter((entry) => entry.themeSectionId === section.id)
            .map((entry) => ({ ...entry, asset: db.assets.find((asset) => asset.id === entry.materialAssetId) }))
            .filter((entry) => entry.asset),
        })),
    };
  }
  const { data: themeRow, error: themeError } = await supabase.from("themes").select("*").eq("id", themeId).maybeSingle();
  if (themeError) throw new Error(themeError.message);
  if (!themeRow) return null;
  const { data, error } = await supabase
    .from("theme_sections")
    .select("*, theme_section_assets(*, material_assets(*))")
    .eq("theme_id", themeId)
    .order("sort_order");
  if (error) throw new Error(error.message);
  return {
    theme: mapTheme(themeRow),
    sections: (data ?? []).map((section) => ({
      ...mapSection(section),
      assets: (section.theme_section_assets ?? []).map(mapSectionAsset),
    })),
  };
}

export async function getPublishedThemeKits() {
  const themes = await getThemes({ publishedOnly: true });
  const kits = await Promise.all(themes.map((theme) => getThemeManifest(theme.id)));
  return kits.filter((manifest): manifest is ThemeManifest => Boolean(manifest)).map((manifest) => themeManifestToKit(manifest));
}

export async function saveThemeSection(section: Partial<ThemeSection> & { themeId: string; name: string; sectionType: string }) {
  const supabase = getSupabaseBrowserClient();
  const record: ThemeSection = {
    id: section.id ?? crypto.randomUUID(),
    themeId: section.themeId,
    name: section.name,
    slug: section.slug ?? slugify(section.name),
    description: section.description ?? null,
    sectionType: section.sectionType,
    minAssetsPerBattle: section.minAssetsPerBattle ?? 0,
    maxAssetsPerBattle: section.maxAssetsPerBattle ?? 12,
    required: section.required ?? false,
    sortOrder: section.sortOrder ?? 0,
  };
  if (!supabase) {
    const db = readLocalDb();
    db.sections = db.sections.filter((candidate) => candidate.id !== record.id);
    db.sections.push(record);
    writeLocalDb(db);
    return record;
  }
  const { data, error } = await supabase
    .from("theme_sections")
    .upsert({ id: record.id, ...sectionToRow(record) }, { onConflict: "id" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Section save failed.");
  return mapSection(data);
}

export async function deleteThemeSection(sectionId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    db.sections = db.sections.filter((section) => section.id !== sectionId);
    db.sectionAssets = db.sectionAssets.filter((entry) => entry.themeSectionId !== sectionId);
    writeLocalDb(db);
    return;
  }
  const { error } = await supabase.from("theme_sections").delete().eq("id", sectionId);
  if (error) throw new Error(error.message);
}

export async function addAssetToSection(sectionId: string, assetId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    if (!db.sectionAssets.some((entry) => entry.themeSectionId === sectionId && entry.materialAssetId === assetId)) {
      db.sectionAssets.push({
        id: crypto.randomUUID(),
        themeSectionId: sectionId,
        materialAssetId: assetId,
        weight: 1,
        enabled: true,
        notes: null,
      });
    }
    writeLocalDb(db);
    return;
  }
  const { error } = await supabase
    .from("theme_section_assets")
    .upsert({ theme_section_id: sectionId, material_asset_id: assetId, enabled: true }, { onConflict: "theme_section_id,material_asset_id" });
  if (error) throw new Error(error.message);
}

export async function removeAssetFromSection(sectionAssetId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    db.sectionAssets = db.sectionAssets.filter((entry) => entry.id !== sectionAssetId);
    writeLocalDb(db);
    return;
  }
  const { error } = await supabase.from("theme_section_assets").delete().eq("id", sectionAssetId);
  if (error) throw new Error(error.message);
}

function roomAllowed(asset: MaterialAsset, room: Pick<CreateBattleInput, "isRanked" | "isWager">) {
  if (asset.safetyStatus === "blocked" || asset.licenseStatus === "blocked") return false;
  if (room.isWager) return asset.allowInWager && asset.safetyStatus === "production_safe";
  if (room.isRanked) return asset.allowInRanked && asset.safetyStatus === "production_safe";
  return asset.allowInCasual;
}

function weightedPick(entries: ThemeSectionAsset[], count: number, random: () => number) {
  const pool = entries.filter((entry) => entry.enabled && entry.asset);
  const picked: ThemeSectionAsset[] = [];
  while (pool.length && picked.length < count) {
    const total = pool.reduce((sum, entry) => sum + Math.max(1, entry.weight), 0);
    let roll = random() * total;
    const index = pool.findIndex((entry) => {
      roll -= Math.max(1, entry.weight);
      return roll <= 0;
    });
    picked.push(pool.splice(Math.max(0, index), 1)[0]);
  }
  return picked;
}

function inputFromLegacyCall(
  themeIdOrInput: string | GenerateBattlePackInput,
  battleId?: string | null,
  room: Pick<CreateBattleInput, "isRanked" | "isWager"> = {},
): GenerateBattlePackInput {
  if (typeof themeIdOrInput !== "string") return themeIdOrInput;
  return {
    themeId: themeIdOrInput,
    battleId: battleId ?? null,
    mode: "random_seeded",
    entryMode: room.isWager ? "wager" : room.isRanked ? "ranked" : "casual",
  };
}

function roomFromEntryMode(entryMode: BattlePackEntryMode): Pick<CreateBattleInput, "isRanked" | "isWager"> {
  return {
    isRanked: entryMode === "ranked",
    isWager: entryMode === "wager",
  };
}

function seededRandom(seed: string) {
  let value = Array.from(seed).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

export async function generateBattlePack(
  themeIdOrInput: string | GenerateBattlePackInput,
  battleId?: string | null,
  room: Pick<CreateBattleInput, "isRanked" | "isWager"> = {},
) {
  const input = inputFromLegacyCall(themeIdOrInput, battleId, room);
  const mode = input.mode ?? "random_seeded";
  const entryMode = input.entryMode ?? "casual";
  const roomPolicy = roomFromEntryMode(entryMode);
  if (entryMode === "wager") throw new Error("Wager mode is disabled.");
  const manifest = await getThemeManifest(input.themeId);
  if (!manifest) throw new Error("Theme not found.");
  const seed = input.seed ?? crypto.randomUUID();
  const random = seededRandom(seed);
  const selected = manifest.sections.flatMap((section) => {
    const allowed = section.assets.filter((entry) => entry.asset && roomAllowed(entry.asset, roomPolicy));
    if (mode === "all" || mode === "manual" || mode === "curator_selected") {
      return allowed.slice(0, section.maxAssetsPerBattle).map((entry) => ({ entry, section }));
    }
    const minimum = Math.min(Math.max(section.minAssetsPerBattle, section.required ? 1 : 0), allowed.length);
    const maximum = Math.min(section.maxAssetsPerBattle, allowed.length);
    const count = maximum <= minimum ? minimum : minimum + Math.floor(random() * (maximum - minimum + 1));
    return weightedPick(allowed, count, random).map((entry) => ({ entry, section }));
  });
  const blocked = selected.find(({ entry }) => entry.asset?.safetyStatus === "blocked");
  if (blocked) throw new Error("Blocked assets cannot enter a battle pack.");
  return persistBattlePack({
    battleId: input.battleId,
    themeId: manifest.theme.id,
    mode,
    seed,
    manifest,
    selections: selected.map(({ entry, section }) => ({
      materialAssetId: entry.materialAssetId,
      themeSectionId: section.id,
      sectionName: section.name,
      asset: entry.asset,
    })),
  });
}

export type PersistBattlePackInput = {
  battleId: string | null;
  themeId: string;
  mode: BattlePackGenerationMode;
  seed: string | null;
  manifest: ThemeManifest;
  selections: Array<{
    materialAssetId: string;
    themeSectionId: string;
    sectionName: string;
    asset?: MaterialAsset;
  }>;
};

/** Freeze a selection into battle_packs/battle_pack_assets in either storage mode. */
export async function persistBattlePack(input: PersistBattlePackInput) {
  if (input.selections.some((selection) => selection.asset?.safetyStatus === "blocked")) {
    throw new Error("Blocked assets cannot enter a battle pack.");
  }
  const pack: BattlePack = {
    id: crypto.randomUUID(),
    battleId: input.battleId,
    themeId: input.themeId,
    generationMode: input.mode,
    seed: input.seed,
    createdAt: now(),
  };
  const packAssets: BattlePackAsset[] = input.selections.map((selection, index) => ({
    id: crypto.randomUUID(),
    battlePackId: pack.id,
    materialAssetId: selection.materialAssetId,
    themeSectionId: selection.themeSectionId,
    sectionName: selection.sectionName,
    sortOrder: index,
    asset: selection.asset,
  }));
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    db.packs.push(pack);
    db.packAssets.push(...packAssets);
    writeLocalDb(db);
  } else {
    const packInsert = await supabase.from("battle_packs").insert({
      id: pack.id,
      battle_id: input.battleId,
      theme_id: pack.themeId,
      generation_mode: pack.generationMode,
      seed: pack.seed,
    });
    if (packInsert.error) throw new Error(packInsert.error.message);
    const assetInsert = await supabase.from("battle_pack_assets").insert(packAssets.map((asset) => ({
      id: asset.id,
      battle_pack_id: asset.battlePackId,
      material_asset_id: asset.materialAssetId,
      theme_section_id: asset.themeSectionId,
      section_name: asset.sectionName,
      sort_order: asset.sortOrder,
    })));
    if (assetInsert.error) throw new Error(assetInsert.error.message);
  }
  return { pack, packAssets, kit: themeManifestToKit(input.manifest, packAssets) };
}

export async function getBattlePackKit(battleId: string, fallbackKit: Kit) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const db = readLocalDb();
    const pack = db.packs.find((candidate) => candidate.battleId === battleId);
    if (!pack) return fallbackKit;
    const manifest = await getThemeManifest(pack.themeId);
    if (!manifest) return fallbackKit;
    const packAssets = db.packAssets
      .filter((asset) => asset.battlePackId === pack.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((entry) => ({ ...entry, asset: db.assets.find((asset) => asset.id === entry.materialAssetId) }))
      .filter((entry) => entry.asset) as BattlePackAsset[];
    return { ...themeManifestToKit(manifest, packAssets), battlePackId: pack.id };
  }
  const { data: pack, error } = await supabase.from("battle_packs").select("*").eq("battle_id", battleId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!pack) return fallbackKit;
  const manifest = await getThemeManifest(pack.theme_id);
  if (!manifest) return fallbackKit;
  const { data: assets, error: assetsError } = await supabase
    .from("battle_pack_assets")
    .select("*, material_assets(*)")
    .eq("battle_pack_id", pack.id)
    .order("sort_order");
  if (assetsError) throw new Error(assetsError.message);
  const packAssets = (assets ?? []).map((row) => ({
    id: row.id,
    battlePackId: row.battle_pack_id,
    materialAssetId: row.material_asset_id,
    themeSectionId: row.theme_section_id,
    sectionName: row.section_name,
    sortOrder: row.sort_order,
    asset: row.material_assets ? mapMaterialAsset(row.material_assets) : undefined,
  })).filter((entry) => entry.asset) as BattlePackAsset[];
  return { ...themeManifestToKit(manifest, packAssets), battlePackId: pack.id };
}
