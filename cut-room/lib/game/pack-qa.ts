"use client";

import { computeRoleDistribution } from "./asset-taxonomy";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { scoreAssetListChemistry, type MemeChemistryReport } from "@/lib/intelligence/meme-chemistry";
import type { Kit, KitAsset, MaterialAsset, PackQaReview } from "./types";

const PACK_QA_REVIEWS_KEY = "meme-surgery:pack-qa-reviews-v1";

export const PACK_QA_COMPOSITION_TAGS = [
  "funny",
  "usable",
  "boring",
  "incoherent",
  "too_ugly",
  "strong",
] as const;

export const PACK_QA_ASSET_FEEDBACK_TAGS = [
  "carried",
  "useless",
  "clashed",
  "funny",
  "needs_redraw",
] as const;

export type PackQaCompositionTag = (typeof PACK_QA_COMPOSITION_TAGS)[number];
export type PackQaAssetFeedbackTag = (typeof PACK_QA_ASSET_FEEDBACK_TAGS)[number];
export type PackQaMode = "all" | "random" | "suggested" | "section";

export type PackQaCompositionLayer = {
  assetId: string;
  name: string;
  url: string;
  category: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
};

export type PackQaComposition = {
  id: string;
  layers: PackQaCompositionLayer[];
  assetsUsed: Array<Pick<KitAsset, "id" | "name" | "thumbnailUrl" | "assetUrl" | "category">>;
};

type SavePackQaReviewInput = {
  themeId: string;
  battlePackId?: string | null;
  memeticStrength: number;
  usability: number;
  visualQuality: number;
  culturalRelevance: number;
  notes?: string | null;
};

type Row = Record<string, any>;

function now() {
  return new Date().toISOString();
}

function mapReview(row: Row): PackQaReview {
  return {
    id: row.id,
    themeId: row.theme_id,
    battlePackId: row.battle_pack_id ?? null,
    memeticStrength: row.memetic_strength,
    usability: row.usability,
    visualQuality: row.visual_quality,
    culturalRelevance: row.cultural_relevance,
    notes: row.notes ?? null,
    createdAt: row.created_at,
  };
}

function readLocalReviews() {
  if (typeof window === "undefined") return [] as PackQaReview[];
  try {
    return JSON.parse(window.localStorage.getItem(PACK_QA_REVIEWS_KEY) ?? "[]") as PackQaReview[];
  } catch {
    window.localStorage.removeItem(PACK_QA_REVIEWS_KEY);
    return [];
  }
}

function writeLocalReviews(reviews: PackQaReview[]) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(PACK_QA_REVIEWS_KEY, JSON.stringify(reviews));
  }
}

function pick<T>(items: T[], random: () => number) {
  return items.length ? items[Math.min(items.length - 1, Math.floor(random() * items.length))] : undefined;
}

function shuffle<T>(items: T[], random: () => number) {
  const remaining = [...items];
  const selected: T[] = [];
  while (remaining.length) {
    selected.push(remaining.splice(Math.floor(random() * remaining.length), 1)[0]);
  }
  return selected;
}

function between(minimum: number, maximum: number, random: () => number) {
  return minimum + (maximum - minimum) * random();
}

function usableAssets(kit: Kit) {
  return kit.assets.filter((asset) =>
    asset.safetyStatus !== "blocked" &&
    asset.licenseStatus !== "blocked" &&
    asset.licenseStatus !== "do_not_use",
  );
}

function visualPool(assets: KitAsset[]) {
  return assets.filter((asset) => !["backgrounds", "effects", "text-snippets"].includes(asset.category));
}

function previewLayer(asset: KitAsset, index: number, random: () => number, profile: "backdrop" | "asset" | "caption" | "effect"): PackQaCompositionLayer {
  const wide = profile === "backdrop" || profile === "effect";
  const baseWidth = wide ? between(82, 110, random) : profile === "caption" ? between(42, 72, random) : between(20, 38, random);
  const baseHeight = wide ? between(70, 105, random) : profile === "caption" ? between(8, 16, random) : between(18, 36, random);
  return {
    assetId: asset.id,
    name: asset.name,
    url: asset.thumbnailUrl ?? asset.assetUrl,
    category: asset.category,
    x: wide ? 50 : between(18, 82, random),
    y: profile === "caption" ? between(72, 89, random) : wide ? 50 : between(18, 78, random),
    width: baseWidth,
    height: baseHeight,
    rotation: profile === "backdrop" ? 0 : between(-18, 18, random),
    zIndex: index,
  };
}

export function generateQaComposition(kit: Kit, random: () => number = Math.random): PackQaComposition {
  const assets = usableAssets(kit);
  const layers: PackQaCompositionLayer[] = [];
  const backdrop = pick(assets.filter((asset) => asset.category === "backgrounds"), random);
  const face = pick(assets.filter((asset) => asset.category === "face-organs"), random);
  const caption = pick(assets.filter((asset) => asset.category === "text-snippets"), random);
  const effect = pick(assets.filter((asset) => asset.category === "effects"), random);
  const visualCount = Math.min(4, Math.max(2, Math.floor(2 + random() * 4)));
  const visuals = shuffle(visualPool(assets), random).slice(0, visualCount);
  const selected = [
    ...(backdrop ? [backdrop] : []),
    ...visuals,
    ...(face ? [face] : []),
    ...(effect ? [effect] : []),
    ...(caption ? [caption] : []),
  ];
  selected.forEach((asset, index) => {
    const profile = asset.category === "backgrounds"
      ? "backdrop"
      : asset.category === "text-snippets"
        ? "caption"
        : asset.category === "effects"
          ? "effect"
          : "asset";
    layers.push(previewLayer(asset, index, random, profile));
  });
  return {
    id: crypto.randomUUID(),
    layers,
    assetsUsed: selected.map((asset) => ({
      id: asset.id,
      name: asset.name,
      thumbnailUrl: asset.thumbnailUrl,
      assetUrl: asset.assetUrl,
      category: asset.category,
    })),
  };
}

export function generateQaCompositions(kit: Kit, count = 10, random: () => number = Math.random) {
  return Array.from({ length: count }, () => generateQaComposition(kit, random));
}

export function sectionCountsForKit(kit: Kit) {
  return kit.assets.reduce<Record<string, number>>((counts, asset) => {
    const key = asset.sectionName ?? asset.category;
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
}

export function packQaSummary(kit: Kit) {
  const chemistry = scoreAssetListChemistry(kit.assets);
  const roleMix = computeRoleDistribution(kit.assets);
  return {
    chemistry,
    roleMix,
    sectionCounts: sectionCountsForKit(kit),
  };
}

export function clampQaRating(value: number) {
  return Math.max(1, Math.min(5, Math.round(value || 1)));
}

export function packQaFixSuggestions(chemistry: MemeChemistryReport, roleMix: ReturnType<typeof computeRoleDistribution>) {
  const suggestions = new Set<string>(chemistry.suggestions);
  if (roleMix.faces < 2) suggestions.add("Add more faces.");
  if (roleMix.captions < 2) suggestions.add("Add better captions.");
  if (roleMix.genericObjects > Math.max(3, roleMix.total * 0.35)) suggestions.add("Remove boring props.");
  if (roleMix.symbols < 2) suggestions.add("Add recognizable symbols.");
  if (roleMix.frames + roleMix.backgrounds < 1) suggestions.add("Add frames/templates.");
  if (roleMix.effects < 1) suggestions.add("Add more cursed assets.");
  return Array.from(suggestions);
}

export async function savePackQaReview(input: SavePackQaReviewInput) {
  const payload = {
    theme_id: input.themeId,
    battle_pack_id: input.battlePackId ?? null,
    memetic_strength: clampQaRating(input.memeticStrength),
    usability: clampQaRating(input.usability),
    visual_quality: clampQaRating(input.visualQuality),
    cultural_relevance: clampQaRating(input.culturalRelevance),
    notes: input.notes ?? null,
  };
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const review: PackQaReview = {
      id: crypto.randomUUID(),
      themeId: payload.theme_id,
      battlePackId: payload.battle_pack_id,
      memeticStrength: payload.memetic_strength,
      usability: payload.usability,
      visualQuality: payload.visual_quality,
      culturalRelevance: payload.cultural_relevance,
      notes: payload.notes,
      createdAt: now(),
    };
    writeLocalReviews([review, ...readLocalReviews()]);
    return review;
  }
  const { data, error } = await supabase.from("pack_qa_reviews").insert(payload).select("*").single();
  if (error || !data) throw new Error(error?.message ?? "Pack QA review save failed.");
  return mapReview(data);
}

export async function getPackQaReviews(themeId?: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const reviews = readLocalReviews();
    return themeId ? reviews.filter((review) => review.themeId === themeId) : reviews;
  }
  let query = supabase.from("pack_qa_reviews").select("*").order("created_at", { ascending: false });
  if (themeId) query = query.eq("theme_id", themeId);
  const { data, error } = await query;
  if (error) return readLocalReviews();
  return (data ?? []).map(mapReview);
}

export function materialAssetsFromKit(kit: Kit): MaterialAsset[] {
  return kit.assets.map((asset) => ({
    id: asset.id,
    name: asset.name,
    description: asset.description ?? null,
    fileUrl: asset.fileUrl ?? asset.assetUrl,
    storagePath: asset.storagePath ?? null,
    thumbnailUrl: asset.thumbnailUrl ?? asset.assetUrl,
    fileType: asset.fileType ?? "image/png",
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
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
  }));
}
