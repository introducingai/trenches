import {
  COMPOSITION_ROLES,
  GAMEPLAY_STATUSES,
  MEMETIC_ROLES,
  RECOGNITION_LEVELS,
  type AssetCategory,
  type CompositionRole,
  type GameplayStatus,
  type KitAsset,
  type MaterialAsset,
  type MemeticRole,
  type RecognitionLevel,
} from "./types";

type TaxonomyInput = Partial<Pick<
  MaterialAsset,
  | "name"
  | "dominantFormat"
  | "tags"
  | "licenseStatus"
  | "safetyStatus"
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
>> & {
  category?: AssetCategory | string | null;
  sectionName?: string | null;
  sectionType?: string | null;
};

export type RoleDistribution = {
  total: number;
  faces: number;
  symbols: number;
  captions: number;
  frames: number;
  effects: number;
  props: number;
  backgrounds: number;
  subjects: number;
  genericObjects: number;
  averageRemixability: number | null;
  averageRecognition: number | null;
};

function includes<T extends readonly string[]>(values: T, value: unknown): value is T[number] {
  return typeof value === "string" && values.includes(value as T[number]);
}

export function isMemeticRole(value: unknown): value is MemeticRole {
  return includes(MEMETIC_ROLES, value);
}

export function isCompositionRole(value: unknown): value is CompositionRole {
  return includes(COMPOSITION_ROLES, value);
}

export function isRecognitionLevel(value: unknown): value is RecognitionLevel {
  return includes(RECOGNITION_LEVELS, value);
}

export function isGameplayStatus(value: unknown): value is GameplayStatus {
  return includes(GAMEPLAY_STATUSES, value);
}

function hasWord(text: string, words: string[]) {
  return words.some((word) => text.includes(word));
}

function unique(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value && value.trim()))));
}

function categoryText(asset: TaxonomyInput) {
  return `${asset.category ?? ""} ${asset.sectionName ?? ""} ${asset.sectionType ?? ""} ${asset.dominantFormat ?? ""}`.toLowerCase();
}

function descriptor(asset: TaxonomyInput) {
  return `${asset.name ?? ""} ${(asset.tags ?? []).join(" ")} ${categoryText(asset)}`.toLowerCase();
}

export function recognitionNumeric(level: RecognitionLevel | null | undefined) {
  if (level === "instantly_recognizable") return 5;
  if (level === "niche_recognizable") return 4;
  if (level === "generic") return 3;
  if (level === "unclear") return 2;
  return 1;
}

export function inferAssetTaxonomy(asset: TaxonomyInput) {
  const text = descriptor(asset);
  const category = categoryText(asset);
  const tags = asset.tags ?? [];
  const isCaption = category.includes("text") || category.includes("caption") || hasWord(text, ["caption", "aura", "404", "liquidity", "responding", "warning"]);
  const isFace = category.includes("face") || hasWord(text, ["face", "wojak", "holder", "trader", "auditor", "patient", "surgeon", "mascot"]);
  const isBackdrop = category.includes("background") || category.includes("backdrop") || hasWord(text, ["desktop", "grid", "browser window"]);
  const isEffect = category.includes("effect") || category.includes("contaminant") || hasWord(text, ["scanline", "glow", "crack", "censor", "smoke"]);
  const isCrypto = category.includes("crypto") || category.includes("chain") || hasWord(text, ["coin", "token", "eth", "btc", "usdt", "usdc", "bnb", "sol", "zec", "uni", "doge"]);
  const isChart = hasWord(text, ["chart", "candle"]);
  const isWarning = hasWord(text, ["warning", "liquidation", "error", "alert", "compliance"]);
  const isInterface = category.includes("ui") || category.includes("interface") || hasWord(text, ["popup", "login", "window", "banner", "loading", "browser"]);
  const isProp = hasWord(text, ["cursor", "folder", "printer", "badge", "cup", "vault", "pump", "cubicle", "spreadsheet"]);

  let memeticRole: MemeticRole = "object";
  if (isFace) memeticRole = "reaction_face";
  else if (isCaption) memeticRole = "caption";
  else if (isBackdrop) memeticRole = "background";
  else if (isEffect) memeticRole = "effect";
  else if (isChart) memeticRole = "chart";
  else if (isWarning) memeticRole = "warning_label";
  else if (isCrypto) memeticRole = "crypto_symbol";
  else if (isInterface) memeticRole = "interface_frame";
  else if (isProp) memeticRole = "prop";

  let compositionRole: CompositionRole = "decoration";
  if (isFace) compositionRole = "subject";
  else if (isCaption) compositionRole = "punchline";
  else if (isBackdrop) compositionRole = "background";
  else if (isEffect) compositionRole = "effect";
  else if (isInterface || isWarning) compositionRole = "frame";
  else if (isCrypto || isChart) compositionRole = "symbol";
  else if (isProp) compositionRole = "context";

  const brandReference = asset.licenseStatus === "brand_reference" || tags.includes("brand-reference") || hasWord(text, ["parody"]);
  const gameplayStatus: GameplayStatus = asset.safetyStatus === "blocked"
    ? "blocked"
    : brandReference
      ? "weak"
      : isCaption || isFace
        ? "strong"
        : isBackdrop || isEffect || isInterface || isProp
          ? "useful"
          : "untested";

  const recognitionLevel: RecognitionLevel = isFace || isCaption || isCrypto
    ? "niche_recognizable"
    : isBackdrop || isEffect || isProp
      ? "generic"
      : "unknown";

  const emotionalEnergy = unique([
    isCaption ? "punchline" : null,
    isFace ? "reaction" : null,
    isWarning || isInterface ? "failure" : null,
    isBackdrop || isInterface ? "old_internet" : null,
    isCrypto || isChart ? "market_panic" : null,
    isProp ? "bureaucratic" : null,
    isEffect ? "contamination" : null,
  ]);

  const culturalDomains = unique([
    isCrypto || isChart ? "crypto" : null,
    isFace || isCaption ? "internet_meme" : null,
    isInterface || isBackdrop ? "old_internet" : null,
    isProp ? "office" : null,
    category.includes("dead") ? "dead_internet" : null,
  ]);

  return {
    memeticRole,
    memeticSubrole: asset.memeticSubrole ?? null,
    emotionalEnergy,
    culturalDomains,
    compositionRole,
    recognitionLevel,
    remixabilityScore: isCaption || isFace || isEffect ? 4 : isBackdrop ? 3 : 2,
    legibilityScore: isCaption || isInterface ? 5 : isFace || isCrypto || isProp ? 4 : 3,
    humorPotentialScore: isCaption || isFace ? 5 : isWarning || isChart ? 4 : isProp || isEffect ? 3 : 2,
    gameplayStatus,
    curatorNotes: asset.curatorNotes ?? null,
  };
}

export function normalizeAssetTaxonomy<T extends TaxonomyInput>(asset: T) {
  const inferred = inferAssetTaxonomy(asset);
  return {
    ...asset,
    memeticRole: isMemeticRole(asset.memeticRole) ? asset.memeticRole : inferred.memeticRole,
    memeticSubrole: asset.memeticSubrole ?? inferred.memeticSubrole,
    emotionalEnergy: asset.emotionalEnergy?.length ? asset.emotionalEnergy : inferred.emotionalEnergy,
    culturalDomains: asset.culturalDomains?.length ? asset.culturalDomains : inferred.culturalDomains,
    compositionRole: isCompositionRole(asset.compositionRole) ? asset.compositionRole : inferred.compositionRole,
    recognitionLevel: isRecognitionLevel(asset.recognitionLevel) ? asset.recognitionLevel : inferred.recognitionLevel,
    remixabilityScore: asset.remixabilityScore ?? inferred.remixabilityScore,
    legibilityScore: asset.legibilityScore ?? inferred.legibilityScore,
    humorPotentialScore: asset.humorPotentialScore ?? inferred.humorPotentialScore,
    gameplayStatus: isGameplayStatus(asset.gameplayStatus) ? asset.gameplayStatus : inferred.gameplayStatus,
    curatorNotes: asset.curatorNotes ?? inferred.curatorNotes,
  };
}

export function roleBadgeLabel(role: MemeticRole | null | undefined) {
  switch (role) {
    case "reaction_face":
    case "character":
      return "FACE";
    case "crypto_symbol":
    case "logo":
    case "chart":
      return "SYMBOL";
    case "caption":
      return "CAPTION";
    case "interface_frame":
    case "news_frame":
    case "warning_label":
      return "FRAME";
    case "effect":
    case "texture":
      return "EFFECT";
    case "background":
      return "BACKDROP";
    case "prop":
    case "market_object":
    case "object":
      return "PROP";
    default:
      return "OTHER";
  }
}

export function computeRoleDistribution(assets: Array<MaterialAsset | KitAsset>): RoleDistribution {
  const normalized = assets.map((asset) => normalizeAssetTaxonomy(asset));
  const recognitionScores = normalized.map((asset) => recognitionNumeric(asset.recognitionLevel));
  const remixScores = normalized.map((asset) => asset.remixabilityScore).filter((score): score is number => typeof score === "number");
  const count = (predicate: (asset: ReturnType<typeof normalizeAssetTaxonomy>) => boolean) => normalized.filter(predicate).length;

  return {
    total: normalized.length,
    faces: count((asset) => asset.memeticRole === "reaction_face" || asset.memeticRole === "character"),
    symbols: count((asset) => asset.memeticRole === "crypto_symbol" || asset.memeticRole === "logo" || asset.memeticRole === "chart" || asset.compositionRole === "symbol"),
    captions: count((asset) => asset.memeticRole === "caption" || asset.compositionRole === "punchline" || asset.compositionRole === "text"),
    frames: count((asset) => asset.memeticRole === "interface_frame" || asset.memeticRole === "news_frame" || asset.memeticRole === "warning_label" || asset.compositionRole === "frame"),
    effects: count((asset) => asset.memeticRole === "effect" || asset.memeticRole === "texture" || asset.compositionRole === "effect"),
    props: count((asset) => asset.memeticRole === "prop" || asset.memeticRole === "market_object" || asset.memeticRole === "object"),
    backgrounds: count((asset) => asset.memeticRole === "background" || asset.compositionRole === "background"),
    subjects: count((asset) => asset.compositionRole === "subject"),
    genericObjects: count((asset) => asset.recognitionLevel === "generic" && (asset.memeticRole === "object" || asset.memeticRole === "prop" || asset.memeticRole === "market_object")),
    averageRemixability: remixScores.length ? remixScores.reduce((sum, score) => sum + score, 0) / remixScores.length : null,
    averageRecognition: recognitionScores.length ? recognitionScores.reduce((sum, score) => sum + score, 0) / recognitionScores.length : null,
  };
}

export function roleMixWarnings(assets: Array<MaterialAsset | KitAsset>) {
  const mix = computeRoleDistribution(assets);
  const warnings: string[] = [];
  if (mix.total === 0) return ["This pack may feel weak: no assets assigned."];
  if (mix.faces === 0) warnings.push("This pack may feel weak: no reaction faces.");
  if (mix.captions === 0) warnings.push("This pack may feel weak: no strong captions.");
  if (mix.frames === 0 && mix.backgrounds === 0) warnings.push("This pack may feel weak: no frame/context assets.");
  if (mix.genericObjects >= Math.max(4, Math.ceil(mix.total * 0.45))) warnings.push("This pack may feel weak: too many generic objects.");
  if (mix.averageRemixability !== null && mix.averageRemixability < 2.5) warnings.push("This pack may feel weak: low average remixability.");
  if (mix.averageRecognition !== null && mix.averageRecognition < 2.4) warnings.push("This pack may feel weak: low average recognition.");
  return warnings;
}
