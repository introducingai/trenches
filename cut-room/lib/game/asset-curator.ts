import { roleMixWarnings } from "./asset-taxonomy";
import {
  addAssetToSection,
  getThemeManifest,
  saveTheme,
  saveThemeSection,
  updateMaterialAsset,
} from "./material-bank";
import {
  CRYPTO_PACK_MUTATIONS,
  CRYPTO_PACK_PROMPTS,
  CRYPTO_PACK_SECTIONS,
} from "./crypto-pack-builder";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";
import type {
  AssetLicenseStatus,
  AssetSafetyStatus,
  CompositionRole,
  GameplayStatus,
  MaterialAsset,
  MaterialAssetFeedback,
  MemeticRole,
  Theme,
  ThemeSection,
} from "./types";

const FEEDBACK_KEY = "meme-surgery:material-asset-feedback-v1";

export const ASSET_CURATOR_FEEDBACK_TAGS = [
  "useful",
  "boring",
  "too_clean",
  "too_messy",
  "needs_redraw",
  "funny",
  "strong_symbol",
  "good_caption",
  "bad_thumbnail",
  "hard_to_use",
  "great_for_canvas",
] as const;

export type AssetCuratorFeedbackTag = (typeof ASSET_CURATOR_FEEDBACK_TAGS)[number];

export type UploadDefaultInput = {
  name: string;
  type?: string;
};

export type BulkMetadataInput = {
  memeticRole?: MemeticRole | "";
  compositionRole?: CompositionRole | "";
  gameplayStatus?: GameplayStatus | "";
  licenseStatus?: AssetLicenseStatus | "";
  safetyStatus?: AssetSafetyStatus | "";
  allowInCasual?: boolean | null;
  allowInRanked?: boolean | null;
  allowInWager?: boolean | null;
  tagsAppend?: string[];
  emotionalEnergyAppend?: string[];
  culturalDomainsAppend?: string[];
};

type Row = Record<string, any>;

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

export function parseChipInput(value: string) {
  return value.split(",").map((entry) => entry.trim()).filter(Boolean);
}

export function appendUnique(current: string[] = [], next: string[] = []) {
  return Array.from(new Set([...current, ...next].map((entry) => entry.trim()).filter(Boolean)));
}

export function assetCuratorUploadDefaults(input: UploadDefaultInput): Partial<MaterialAsset> {
  const lower = input.name.toLowerCase();
  const isJpeg = input.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg");
  return {
    licenseStatus: "review_required",
    safetyStatus: "review_required",
    gameplayStatus: isJpeg ? "archive_only" : "untested",
    allowInCasual: !isJpeg,
    allowInRanked: false,
    allowInWager: false,
    curatorNotes: isJpeg
      ? "JPEG uploaded through Asset Curator as reference-only until rights and gameplay use are reviewed."
      : "Uploaded through Asset Curator. Review rights before production use.",
  };
}

export function bulkMetadataPatch(asset: MaterialAsset, input: BulkMetadataInput): Partial<MaterialAsset> {
  const patch: Partial<MaterialAsset> = {};
  if (input.memeticRole) patch.memeticRole = input.memeticRole;
  if (input.compositionRole) patch.compositionRole = input.compositionRole;
  if (input.gameplayStatus) patch.gameplayStatus = input.gameplayStatus;
  if (input.licenseStatus) patch.licenseStatus = input.licenseStatus;
  if (input.safetyStatus) patch.safetyStatus = input.safetyStatus;
  if (typeof input.allowInCasual === "boolean") patch.allowInCasual = input.allowInCasual;
  if (typeof input.allowInRanked === "boolean") patch.allowInRanked = input.allowInRanked;
  if (typeof input.allowInWager === "boolean") patch.allowInWager = input.allowInWager;
  if (input.tagsAppend?.length) patch.tags = appendUnique(asset.tags, input.tagsAppend);
  if (input.emotionalEnergyAppend?.length) patch.emotionalEnergy = appendUnique(asset.emotionalEnergy, input.emotionalEnergyAppend);
  if (input.culturalDomainsAppend?.length) patch.culturalDomains = appendUnique(asset.culturalDomains, input.culturalDomainsAppend);
  return patch;
}

export function duplicateCuratorMetadata(source: MaterialAsset): Partial<MaterialAsset> {
  return {
    description: source.description,
    memeticRole: source.memeticRole,
    memeticSubrole: source.memeticSubrole,
    compositionRole: source.compositionRole,
    emotionalEnergy: source.emotionalEnergy,
    culturalDomains: source.culturalDomains,
    tags: source.tags,
    recognitionLevel: source.recognitionLevel,
    remixabilityScore: source.remixabilityScore,
    legibilityScore: source.legibilityScore,
    humorPotentialScore: source.humorPotentialScore,
    gameplayStatus: source.gameplayStatus,
    licenseStatus: source.licenseStatus,
    safetyStatus: source.safetyStatus,
    sourceUrl: source.sourceUrl,
    attributionText: source.attributionText,
    notes: source.notes,
    curatorNotes: source.curatorNotes,
    allowInCasual: source.allowInCasual,
    allowInRanked: source.allowInRanked,
    allowInWager: source.allowInWager,
  };
}

export function buildThemeSectionAssignments(sectionId: string, assetIds: string[]) {
  return Array.from(new Set(assetIds)).map((assetId) => ({ sectionId, assetId }));
}

export function testCanvasUrl(themeId?: string, assetIds: string[] = []) {
  const params = new URLSearchParams();
  if (themeId) params.set("themeId", themeId);
  if (assetIds.length) params.set("assetIds", assetIds.join(","));
  const query = params.toString();
  return query ? `/test-canvas?${query}` : "/test-canvas";
}

export function soloBattleUrl(themeId?: string) {
  return themeId ? `/solo-battle?themeId=${encodeURIComponent(themeId)}` : "/solo-battle";
}

function mapFeedback(row: Row): MaterialAssetFeedback {
  return {
    id: row.id,
    materialAssetId: row.material_asset_id,
    feedbackTags: row.feedback_tags ?? [],
    notes: row.notes ?? null,
    createdAt: row.created_at,
  };
}

function readLocalFeedback() {
  if (typeof window === "undefined") return [] as MaterialAssetFeedback[];
  try {
    return JSON.parse(window.localStorage.getItem(FEEDBACK_KEY) ?? "[]") as MaterialAssetFeedback[];
  } catch {
    window.localStorage.removeItem(FEEDBACK_KEY);
    return [];
  }
}

function writeLocalFeedback(feedback: MaterialAssetFeedback[]) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedback));
  }
}

export async function getMaterialAssetFeedback() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return readLocalFeedback();
  const { data, error } = await supabase
    .from("material_asset_feedback")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return readLocalFeedback();
  return (data ?? []).map(mapFeedback);
}

export async function saveMaterialAssetFeedback(
  materialAssetId: string,
  feedbackTags: string[],
  notes: string | null = null,
) {
  const cleanTags = appendUnique([], feedbackTags).filter((tag) =>
    ASSET_CURATOR_FEEDBACK_TAGS.includes(tag as AssetCuratorFeedbackTag),
  );
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const feedback = readLocalFeedback();
    const item: MaterialAssetFeedback = {
      id: crypto.randomUUID(),
      materialAssetId,
      feedbackTags: cleanTags,
      notes,
      createdAt: now(),
    };
    writeLocalFeedback([item, ...feedback]);
    return item;
  }
  const { data, error } = await supabase
    .from("material_asset_feedback")
    .insert({
      material_asset_id: materialAssetId,
      feedback_tags: cleanTags,
      notes,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Asset feedback save failed.");
  return mapFeedback(data);
}

export async function applyBulkMetadata(assets: MaterialAsset[], input: BulkMetadataInput) {
  const updated: MaterialAsset[] = [];
  for (const asset of assets) {
    const patch = bulkMetadataPatch(asset, input);
    if (Object.keys(patch).length) updated.push(await updateMaterialAsset(asset.id, patch));
  }
  return updated;
}

export async function assignSelectedAssetsToSection(sectionId: string, assetIds: string[]) {
  const assignments = buildThemeSectionAssignments(sectionId, assetIds);
  for (const assignment of assignments) {
    await addAssetToSection(assignment.sectionId, assignment.assetId);
  }
  return assignments;
}

export function cryptoCultureThemeTemplateSpec() {
  return {
    title: "Crypto Culture Theme",
    description: "Manual curation workspace for crypto symbols, reaction faces, captions, frames, effects, and backdrops.",
    culturalContext: "Crypto Twitter, market panic, protocol dashboards, chain symbolism, and public meme formats.",
    prompts: CRYPTO_PACK_PROMPTS,
    mutationRules: CRYPTO_PACK_MUTATIONS,
    sections: CRYPTO_PACK_SECTIONS.map((section) => ({
      name: section.name,
      slug: section.slug,
      sectionType: section.sectionType,
      minAssetsPerBattle: section.minAssetsPerBattle,
      maxAssetsPerBattle: section.maxAssetsPerBattle,
      required: section.required,
    })),
  };
}

export async function createCryptoCultureThemeTemplate(title = "Crypto Culture Theme") {
  const spec = cryptoCultureThemeTemplateSpec();
  const theme = await saveTheme({
    title,
    slug: `${slugify(title)}-${Date.now().toString(36)}`,
    description: spec.description,
    culturalContext: spec.culturalContext,
    status: "draft",
    promptBank: spec.prompts,
    mutationRules: spec.mutationRules,
  });
  const sections: ThemeSection[] = [];
  for (let index = 0; index < spec.sections.length; index += 1) {
    const section = spec.sections[index];
    sections.push(await saveThemeSection({
      themeId: theme.id,
      name: section.name,
      slug: section.slug,
      sectionType: section.sectionType,
      minAssetsPerBattle: section.minAssetsPerBattle,
      maxAssetsPerBattle: section.maxAssetsPerBattle,
      required: section.required,
      sortOrder: index,
    }));
  }
  return { theme, sections };
}

export async function createTemporaryThemeFromSelection(assetIds: string[]) {
  const title = `CURATOR_TEST_${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "")}`;
  const theme = await saveTheme({
    title,
    slug: `${slugify(title)}-${Date.now().toString(36)}`,
    description: "Temporary Asset Curator test theme.",
    culturalContext: "Temporary curation pack for direct canvas testing.",
    status: "draft",
    promptBank: ["Test these selected assets on the surgery table."],
    mutationRules: ["Make one selected asset carry the joke."],
  });
  const section = await saveThemeSection({
    themeId: theme.id,
    name: "Curated Selection",
    slug: "curated-selection",
    sectionType: "office-objects",
    maxAssetsPerBattle: Math.max(12, assetIds.length),
    sortOrder: 0,
  });
  await assignSelectedAssetsToSection(section.id, assetIds);
  return { theme, section };
}

export async function themeCuratorReport(themeId: string) {
  const manifest = await getThemeManifest(themeId);
  if (!manifest) return null;
  const assets = manifest.sections.flatMap((section) =>
    section.assets.map((entry) => entry.asset).filter((asset): asset is MaterialAsset => Boolean(asset)),
  );
  return {
    manifest,
    warnings: roleMixWarnings(assets),
    chemistry: scoreAssetListChemistry(assets),
  };
}

export function manyReviewRequiredWarning(assets: MaterialAsset[]) {
  const count = assets.filter((asset) =>
    asset.safetyStatus === "review_required" ||
    asset.licenseStatus === "review_required" ||
    asset.licenseStatus === "brand_reference" ||
    asset.licenseStatus === "archive_only",
  ).length;
  return count >= Math.max(3, assets.length * 0.35) ? `Many assets still need review: ${count}/${assets.length}.` : null;
}

export function themeDisplayName(theme: Theme | null | undefined) {
  return theme ? `${theme.title} (${theme.status})` : "No theme selected";
}
