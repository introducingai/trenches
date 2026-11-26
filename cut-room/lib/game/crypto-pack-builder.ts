import { computeRoleDistribution, roleMixWarnings } from "./asset-taxonomy";
import type {
  AssetCategory,
  AssetLicenseStatus,
  AssetSafetyStatus,
  CompositionRole,
  GameplayStatus,
  MaterialAsset,
  MemeticRole,
} from "./types";

export const CRYPTO_PACK_PROMPTS = [
  "Make a token that knows it is doomed.",
  "Perform emergency surgery on a dying chart.",
  "Design the warning poster for a cursed airdrop.",
  "Make a goblin trader discover culture.",
  "Turn a liquidation into a religious event.",
  "Make a meme coin look like enterprise software.",
  "Design the postmortem screen for a failed pump.",
  "Make ETH look like ancient infrastructure.",
  "Make Zcash look like forbidden money.",
  "Make Solana look like it survived a server room fire.",
];

export const CRYPTO_PACK_MUTATIONS = [
  "Use at least one reaction face.",
  "Use exactly two chain symbols.",
  "Invert one object.",
  "Make the chart the villain.",
  "Add a warning label.",
  "Make it look like an official announcement.",
  "Add one object that does not belong.",
  "Make it more cursed.",
  "Remove all green.",
  "Add a fake compliance notice.",
];

export type CryptoPackSectionId =
  | "chain-symbols"
  | "reaction-faces"
  | "market-objects"
  | "caption-grafts"
  | "interface-frames"
  | "effects"
  | "backdrops";

export type CryptoPackMetadata = {
  memeticRole: MemeticRole;
  compositionRole: CompositionRole;
  culturalDomains: string[];
  emotionalEnergy: string[];
  licenseStatus: AssetLicenseStatus;
  safetyStatus: AssetSafetyStatus;
  gameplayStatus: GameplayStatus;
  allowInCasual: boolean;
  allowInRanked: boolean;
  allowInWager: boolean;
};

export type CryptoPackSection = {
  id: CryptoPackSectionId;
  name: string;
  slug: string;
  sectionType: AssetCategory;
  minAssetsPerBattle: number;
  maxAssetsPerBattle: number;
  required: boolean;
  defaultMetadata: CryptoPackMetadata;
};

export const CRYPTO_PACK_SECTIONS: CryptoPackSection[] = [
  {
    id: "chain-symbols",
    name: "Chain Symbols",
    slug: "chain-symbols",
    sectionType: "crypto-objects",
    minAssetsPerBattle: 2,
    maxAssetsPerBattle: 8,
    required: true,
    defaultMetadata: {
      memeticRole: "crypto_symbol",
      compositionRole: "symbol",
      culturalDomains: ["crypto"],
      emotionalEnergy: ["market_panic"],
      licenseStatus: "brand_reference",
      safetyStatus: "review_required",
      gameplayStatus: "weak",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
  {
    id: "reaction-faces",
    name: "Reaction Faces",
    slug: "reaction-faces",
    sectionType: "face-organs",
    minAssetsPerBattle: 2,
    maxAssetsPerBattle: 6,
    required: true,
    defaultMetadata: {
      memeticRole: "reaction_face",
      compositionRole: "subject",
      culturalDomains: ["internet_meme", "crypto_twitter"],
      emotionalEnergy: ["reaction", "cope"],
      licenseStatus: "review_required",
      safetyStatus: "review_required",
      gameplayStatus: "untested",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
  {
    id: "market-objects",
    name: "Market Objects",
    slug: "market-objects",
    sectionType: "office-objects",
    minAssetsPerBattle: 1,
    maxAssetsPerBattle: 8,
    required: false,
    defaultMetadata: {
      memeticRole: "market_object",
      compositionRole: "context",
      culturalDomains: ["crypto", "markets"],
      emotionalEnergy: ["market_panic"],
      licenseStatus: "review_required",
      safetyStatus: "review_required",
      gameplayStatus: "untested",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
  {
    id: "caption-grafts",
    name: "Caption Grafts",
    slug: "caption-grafts",
    sectionType: "text-snippets",
    minAssetsPerBattle: 2,
    maxAssetsPerBattle: 6,
    required: true,
    defaultMetadata: {
      memeticRole: "caption",
      compositionRole: "punchline",
      culturalDomains: ["crypto_twitter"],
      emotionalEnergy: ["punchline", "failure"],
      licenseStatus: "review_required",
      safetyStatus: "review_required",
      gameplayStatus: "untested",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
  {
    id: "interface-frames",
    name: "Interface Frames",
    slug: "interface-frames",
    sectionType: "ui-elements",
    minAssetsPerBattle: 1,
    maxAssetsPerBattle: 5,
    required: false,
    defaultMetadata: {
      memeticRole: "interface_frame",
      compositionRole: "frame",
      culturalDomains: ["crypto", "software"],
      emotionalEnergy: ["official", "failure"],
      licenseStatus: "review_required",
      safetyStatus: "review_required",
      gameplayStatus: "untested",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
  {
    id: "effects",
    name: "Effects",
    slug: "effects",
    sectionType: "effects",
    minAssetsPerBattle: 0,
    maxAssetsPerBattle: 4,
    required: false,
    defaultMetadata: {
      memeticRole: "effect",
      compositionRole: "effect",
      culturalDomains: ["internet_meme"],
      emotionalEnergy: ["contamination"],
      licenseStatus: "review_required",
      safetyStatus: "review_required",
      gameplayStatus: "untested",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
  {
    id: "backdrops",
    name: "Backdrops",
    slug: "backdrops",
    sectionType: "backgrounds",
    minAssetsPerBattle: 1,
    maxAssetsPerBattle: 2,
    required: true,
    defaultMetadata: {
      memeticRole: "background",
      compositionRole: "background",
      culturalDomains: ["crypto", "software"],
      emotionalEnergy: ["context"],
      licenseStatus: "review_required",
      safetyStatus: "review_required",
      gameplayStatus: "untested",
      allowInCasual: true,
      allowInRanked: false,
      allowInWager: false,
    },
  },
];

export function sectionById(sectionId: CryptoPackSectionId) {
  return CRYPTO_PACK_SECTIONS.find((section) => section.id === sectionId) ?? CRYPTO_PACK_SECTIONS[0];
}

export function metadataForSection(sectionId: CryptoPackSectionId): CryptoPackMetadata {
  return { ...sectionById(sectionId).defaultMetadata };
}

export function buildCryptoAssetPatch(sectionId: CryptoPackSectionId, metadata: CryptoPackMetadata) {
  const section = sectionById(sectionId);
  return {
    dominantFormat: section.sectionType,
    memeticRole: metadata.memeticRole,
    compositionRole: metadata.compositionRole,
    culturalDomains: metadata.culturalDomains,
    emotionalEnergy: metadata.emotionalEnergy,
    licenseStatus: metadata.licenseStatus,
    safetyStatus: metadata.safetyStatus,
    gameplayStatus: metadata.gameplayStatus,
    allowInCasual: metadata.allowInCasual,
    allowInRanked: metadata.allowInRanked,
    allowInWager: metadata.allowInWager,
    tags: ["crypto-culture", section.slug, metadata.memeticRole, metadata.compositionRole],
    curatorNotes: `Uploaded through Crypto Culture Pack Builder: ${section.name}.`,
  } satisfies Partial<MaterialAsset>;
}

export function kitLabUrl(themeId: string) {
  return `/kit-lab?kit=${encodeURIComponent(themeId)}`;
}

export function cryptoPackQuality(assets: MaterialAsset[]) {
  const roleMix = computeRoleDistribution(assets);
  const sectionCounts = Object.fromEntries(CRYPTO_PACK_SECTIONS.map((section) => [
    section.id,
    assets.filter((asset) => asset.dominantFormat === section.sectionType || asset.tags.includes(section.slug)).length,
  ]));
  const weakWarnings = roleMixWarnings(assets);
  const safetyWarnings = assets
    .filter((asset) => asset.safetyStatus !== "production_safe" || asset.licenseStatus === "brand_reference" || asset.licenseStatus === "archive_only")
    .map((asset) => `${asset.name}: ${asset.licenseStatus} / ${asset.safetyStatus}`);
  const recognitionWarnings = assets
    .filter((asset) => asset.recognitionLevel === "unknown" || asset.recognitionLevel === "unclear")
    .map((asset) => `${asset.name}: recognition ${asset.recognitionLevel}`);

  return {
    roleMix,
    sectionCounts,
    weakWarnings,
    safetyWarnings,
    recognitionWarnings,
  };
}
