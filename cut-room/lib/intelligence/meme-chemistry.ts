import { computeRoleDistribution, normalizeAssetTaxonomy, recognitionNumeric } from "@/lib/game/asset-taxonomy";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getAssetUsageStats } from "@/lib/game/intelligence";
import { getThemeManifest } from "@/lib/game/material-bank";
import type { BattlePackAsset, KitAsset, MaterialAsset } from "@/lib/game/types";

type ChemistryAsset = MaterialAsset | KitAsset;

export type MemeChemistryReport = {
  totalScore: number;
  roleMixScore: number;
  recognitionScore: number;
  remixabilityScore: number;
  humorPotentialScore: number;
  diversityScore: number;
  safetyScore: number;
  warnings: string[];
  suggestions: string[];
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function tagsOf(asset: ChemistryAsset) {
  return asset.tags ?? [];
}

function roleOf(asset: ChemistryAsset) {
  return normalizeAssetTaxonomy(asset).memeticRole;
}

function compositionOf(asset: ChemistryAsset) {
  return normalizeAssetTaxonomy(asset).compositionRole;
}

function scoreRoleMix(assets: ChemistryAsset[], warnings: string[], suggestions: string[]) {
  const mix = computeRoleDistribution(assets);
  const contextAssets = mix.backgrounds + mix.frames + assets.filter((asset) => compositionOf(asset) === "context").length;
  const objectAssets = mix.symbols + mix.props;
  let score = 0;
  if (contextAssets >= 1) score += 20;
  else {
    warnings.push("Weak: no backdrop, frame, or context asset.");
    suggestions.push("Add at least one backdrop, official-looking frame, or context prop.");
  }
  if (mix.faces >= 2) score += 25;
  else if (mix.faces === 1) {
    score += 12;
    warnings.push("Weak: only one reaction face.");
    suggestions.push("Add another reaction or character asset so compositions have social energy.");
  } else {
    warnings.push("Weak: no reaction faces.");
    suggestions.push("Add 2-5 reaction faces or characters.");
  }
  if (objectAssets >= 2) score += 20;
  else {
    warnings.push("Weak: not enough symbols or objects.");
    suggestions.push("Add chain symbols, market objects, props, or charts.");
  }
  if (mix.captions >= 2) score += 25;
  else {
    warnings.push("Weak: no strong captions.");
    suggestions.push("Add at least two punchline caption grafts.");
  }
  if (mix.effects >= 1) score += 10;
  if (mix.genericObjects > Math.max(3, assets.length * 0.35)) {
    score -= 18;
    warnings.push("Weak: too many generic props.");
    suggestions.push("Replace generic props with recognizable symbols, faces, or caption assets.");
  }
  return clamp(score);
}

function scoreRecognition(assets: ChemistryAsset[], suggestions: string[]) {
  const normalized = assets.map((asset) => normalizeAssetTaxonomy(asset));
  const domainCounts = new Map<string, number>();
  normalized.flatMap((asset) => asset.culturalDomains ?? []).forEach((domain) => {
    domainCounts.set(domain, (domainCounts.get(domain) ?? 0) + 1);
  });
  const nicheTheme = Array.from(domainCounts.values()).some((count) => count >= Math.max(2, assets.length * 0.25));
  const scores = normalized.map((asset) => {
    if (asset.recognitionLevel === "instantly_recognizable") return 100;
    if (asset.recognitionLevel === "niche_recognizable") return nicheTheme ? 90 : 78;
    if (asset.recognitionLevel === "generic") return 55;
    if (asset.recognitionLevel === "unclear") return 20;
    return 35;
  });
  const score = clamp(average(scores));
  if (score < 55) suggestions.push("Improve silhouettes or labels so assets read faster at thumbnail size.");
  return score;
}

function scoreRemixability(assets: ChemistryAsset[], warnings: string[], suggestions: string[]) {
  const normalized = assets.map((asset) => normalizeAssetTaxonomy(asset));
  const scores = normalized.map((asset) => (asset.remixabilityScore ?? 2.5) * 20);
  let score = average(scores);
  const weakCount = normalized.filter((asset) =>
    asset.gameplayStatus === "boring" ||
    asset.gameplayStatus === "weak" ||
    asset.gameplayStatus === "needs_redraw",
  ).length;
  score -= weakCount * 6;
  if (weakCount) {
    warnings.push(`Risk: ${weakCount} asset${weakCount === 1 ? "" : "s"} marked weak, boring, or needs redraw.`);
    suggestions.push("Redraw or replace weak assets before using this pack in public rooms.");
  }
  return clamp(score);
}

function scoreHumor(assets: ChemistryAsset[], suggestions: string[]) {
  const normalized = assets.map((asset) => normalizeAssetTaxonomy(asset));
  let score = average(normalized.map((asset) => (asset.humorPotentialScore ?? 2.5) * 20));
  const roles = new Set(normalized.map((asset) => asset.memeticRole));
  const hasSeriousSymbol = normalized.some((asset) =>
    asset.memeticRole === "crypto_symbol" ||
    asset.memeticRole === "logo" ||
    asset.memeticRole === "interface_frame" ||
    asset.memeticRole === "warning_label",
  );
  const hasCursedFace = normalized.some((asset) => asset.memeticRole === "reaction_face" || asset.memeticRole === "character");
  const hasCaption = normalized.some((asset) => asset.memeticRole === "caption");
  if (hasSeriousSymbol && hasCursedFace && hasCaption) score += 15;
  if (roles.size >= 5) score += 6;
  if (score < 55) suggestions.push("Add stronger contrast: serious symbols plus cursed faces plus sharper captions.");
  return clamp(score);
}

function scoreDiversity(assets: ChemistryAsset[], warnings: string[], suggestions: string[]) {
  if (!assets.length) return 0;
  const normalized = assets.map((asset) => normalizeAssetTaxonomy(asset));
  const uniqueRoles = new Set(normalized.map((asset) => asset.memeticRole)).size;
  const uniqueComposition = new Set(normalized.map((asset) => asset.compositionRole)).size;
  const allTags = normalized.flatMap(tagsOf);
  const mostCommonTag = Math.max(0, ...Array.from(new Set(allTags)).map((tag) => allTags.filter((entry) => entry === tag).length));
  let score = Math.min(45, uniqueRoles * 9) + Math.min(35, uniqueComposition * 7) + 20;
  if (mostCommonTag > Math.max(4, assets.length * 0.45)) {
    score -= 20;
    warnings.push("Risk: too many assets share the same tag.");
    suggestions.push("Add assets from adjacent cultural domains or different visual formats.");
  }
  return clamp(score);
}

function scoreSafety(assets: ChemistryAsset[], warnings: string[], suggestions: string[], mode: "demo" | "casual" | "ranked" | "wager") {
  let score = 100;
  const normalized = assets.map((asset) => normalizeAssetTaxonomy(asset));
  const blocked = normalized.filter((asset) => asset.safetyStatus === "blocked" || asset.licenseStatus === "blocked");
  const review = normalized.filter((asset) => asset.safetyStatus === "review_required" || asset.licenseStatus === "review_required");
  const archive = normalized.filter((asset) => asset.licenseStatus === "archive_only" || asset.gameplayStatus === "archive_only");
  const brand = normalized.filter((asset) => asset.licenseStatus === "brand_reference");
  score -= blocked.length * 70;
  score -= review.length * (mode === "ranked" || mode === "wager" ? 12 : 6);
  score -= archive.length * 18;
  score -= brand.length * (mode === "ranked" || mode === "wager" ? 16 : 8);
  if (blocked.length) warnings.push(`Risk: ${blocked.length} blocked asset${blocked.length === 1 ? "" : "s"} in the pack.`);
  if (review.length) warnings.push(`Risk: ${review.length} asset${review.length === 1 ? "" : "s"} require review.`);
  if (archive.length) warnings.push(`Risk: ${archive.length} archive-only asset${archive.length === 1 ? "" : "s"}.`);
  if (brand.length) warnings.push(`Risk: ${brand.length} brand-reference asset${brand.length === 1 ? "" : "s"}.`);
  if (blocked.length || review.length || archive.length || brand.length) suggestions.push("Clear, redraw, or replace flagged assets before ranked or public use.");
  return clamp(score);
}

function performanceSuggestions(assets: ChemistryAsset[], usageCounts?: Record<string, number>) {
  if (!usageCounts) return [];
  const overused = assets.filter((asset) => (usageCounts[asset.id] ?? 0) >= 10);
  return overused.length ? [`Explore underused alternatives; ${overused.length} asset${overused.length === 1 ? "" : "s"} are already heavily used.`] : [];
}

export function scoreAssetListChemistry(
  assets: ChemistryAsset[],
  options: { mode?: "demo" | "casual" | "ranked" | "wager"; usageCounts?: Record<string, number> } = {},
): MemeChemistryReport {
  const warnings: string[] = [];
  const suggestions: string[] = [];
  if (!assets.length) {
    return {
      totalScore: 0,
      roleMixScore: 0,
      recognitionScore: 0,
      remixabilityScore: 0,
      humorPotentialScore: 0,
      diversityScore: 0,
      safetyScore: 0,
      warnings: ["Weak: no assets available."],
      suggestions: ["Add faces, captions, symbols, context frames, and effects."],
    };
  }
  const roleMixScore = scoreRoleMix(assets, warnings, suggestions);
  const recognitionScore = scoreRecognition(assets, suggestions);
  const remixabilityScore = scoreRemixability(assets, warnings, suggestions);
  const humorPotentialScore = scoreHumor(assets, suggestions);
  const diversityScore = scoreDiversity(assets, warnings, suggestions);
  const safetyScore = scoreSafety(assets, warnings, suggestions, options.mode ?? "casual");
  suggestions.push(...performanceSuggestions(assets, options.usageCounts));
  const totalScore = clamp(
    roleMixScore * 0.25 +
    recognitionScore * 0.15 +
    remixabilityScore * 0.18 +
    humorPotentialScore * 0.17 +
    diversityScore * 0.12 +
    safetyScore * 0.13,
  );
  return {
    totalScore,
    roleMixScore,
    recognitionScore,
    remixabilityScore,
    humorPotentialScore,
    diversityScore,
    safetyScore,
    warnings: Array.from(new Set(warnings)),
    suggestions: Array.from(new Set(suggestions)),
  };
}

export function chemistryLabel(score: number, safetyScore = 100) {
  if (safetyScore < 60) return "Needs Review";
  if (score >= 82) return "Strong";
  if (score >= 65) return "Good";
  if (score >= 45) return "Experimental";
  return "Needs Review";
}

export async function scoreThemeChemistry(themeId: string) {
  const manifest = await getThemeManifest(themeId);
  if (!manifest) throw new Error("Theme not found.");
  const usageStats = await getAssetUsageStats().catch(() => []);
  const usageCounts = Object.fromEntries(usageStats.map((entry) => [entry.materialAssetId, entry.timesUsed]));
  return scoreAssetListChemistry(
    manifest.sections.flatMap((section) => section.assets.map((entry) => entry.asset).filter((asset): asset is MaterialAsset => Boolean(asset))),
    { usageCounts },
  );
}

async function getBattlePackAssets(battlePackId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Battle pack lookup by id requires Supabase. Pass an asset list in local demo mode.");
  const { data, error } = await supabase
    .from("battle_pack_assets")
    .select("*, material_assets(*)")
    .eq("battle_pack_id", battlePackId)
    .order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.material_assets).filter(Boolean) as MaterialAsset[];
}

export async function scoreBattlePackChemistry(input: string | Array<ChemistryAsset | BattlePackAsset>) {
  const assets = typeof input === "string"
    ? await getBattlePackAssets(input)
    : input.map((entry) => "asset" in entry && entry.asset ? entry.asset : entry as ChemistryAsset);
  return scoreAssetListChemistry(assets);
}
