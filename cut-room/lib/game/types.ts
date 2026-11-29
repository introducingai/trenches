export type BattleStatus =
  | "waiting"
  | "countdown"
  | "creating"
  | "mutation_revealed"
  | "submitting_locked"
  | "voting"
  | "reveal"
  | "finished"
  | "cancelled";
export type Medal = "gold" | "silver" | "bronze";
export type EconomyMode = "free" | "devnet_wager";
export type SettlementStatus = "not_applicable" | "pending" | "settled" | "failed";

export type GuestUser = {
  resident?: string | null;
  id: string;
  displayName: string;
};

export type CanvasStroke = {
  id: string;
  color: string;
  points: number[];
  size: number;
};

export const ASSET_CATEGORIES = [
  "backgrounds",
  "ui-elements",
  "crypto-objects",
  "face-organs",
  "office-objects",
  "effects",
  "text-snippets",
  "memes",
] as const;

export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const ASSET_LICENSE_STATUSES = [
  "original",
  "cc0",
  "public_domain",
  "licensed",
  "review_required",
  "brand_reference",
  "archive_only",
  "blocked",
  "do_not_use",
] as const;

export type AssetLicenseStatus = (typeof ASSET_LICENSE_STATUSES)[number];

export const ASSET_SAFETY_STATUSES = [
  "production_safe",
  "review_required",
  "local_only",
  "blocked",
] as const;

export type AssetSafetyStatus = (typeof ASSET_SAFETY_STATUSES)[number];

export const MEMETIC_ROLES = [
  "reaction_face",
  "character",
  "crypto_symbol",
  "market_object",
  "interface_frame",
  "caption",
  "background",
  "effect",
  "prop",
  "logo",
  "chart",
  "news_frame",
  "warning_label",
  "object",
  "texture",
  "other",
] as const;

export type MemeticRole = (typeof MEMETIC_ROLES)[number];

export const COMPOSITION_ROLES = [
  "subject",
  "antagonist",
  "context",
  "punchline",
  "frame",
  "background",
  "decoration",
  "effect",
  "text",
  "symbol",
] as const;

export type CompositionRole = (typeof COMPOSITION_ROLES)[number];

export const RECOGNITION_LEVELS = [
  "instantly_recognizable",
  "niche_recognizable",
  "generic",
  "unclear",
  "unknown",
] as const;

export type RecognitionLevel = (typeof RECOGNITION_LEVELS)[number];

export const GAMEPLAY_STATUSES = [
  "untested",
  "useful",
  "strong",
  "weak",
  "boring",
  "needs_redraw",
  "archive_only",
  "blocked",
] as const;

export type GameplayStatus = (typeof GAMEPLAY_STATUSES)[number];

export type KitAsset = {
  id: string;
  kitId: string;
  name: string;
  description?: string | null;
  assetUrl: string;
  fileUrl?: string;
  storagePath?: string | null;
  thumbnailUrl?: string | null;
  fileType?: string;
  width?: number | null;
  height?: number | null;
  hasTransparency?: boolean;
  dominantFormat?: string | null;
  kind: "sticker" | "background";
  category: AssetCategory;
  sectionId?: string | null;
  sectionName?: string | null;
  sectionSlug?: string | null;
  sortOrder: number;
  licenseStatus: AssetLicenseStatus;
  safetyStatus: AssetSafetyStatus;
  sourceUrl: string | null;
  attributionText: string | null;
  notes: string | null;
  allowInRanked: boolean;
  allowInWager: boolean;
  allowInPublicArchive: boolean;
  tags: string[];
  memeticRole?: MemeticRole | null;
  memeticSubrole?: string | null;
  emotionalEnergy?: string[];
  culturalDomains?: string[];
  compositionRole?: CompositionRole | null;
  recognitionLevel?: RecognitionLevel;
  remixabilityScore?: number | null;
  legibilityScore?: number | null;
  humorPotentialScore?: number | null;
  gameplayStatus?: GameplayStatus;
  curatorNotes?: string | null;
};

export type Kit = {
  id: string;
  slug: string;
  name: string;
  description: string;
  visualStyle: string | null;
  licenseType: string | null;
  publicationStatus: string | null;
  prompts: string[];
  mutationRules: string[];
  assets: KitAsset[];
  sourceType?: "kit" | "theme" | "battle-pack";
  themeId?: string;
  battlePackId?: string;
};

export type Battle = {
  id: string;
  sessionId?: string;
  roundId?: string;
  roundNumber?: number;
  targetWins?: number;
  roomCode: string;
  title: string;
  prompt: string;
  durationSeconds: number;
  maxPlayers: number;
  kitId: string;
  hostUserId: string;
  isRanked: boolean;
  isWager: boolean;
  economyMode?: EconomyMode;
  entryFeeLamports?: number;
  rakeBps?: number;
  escrowAddress?: string | null;
  settlementStatus?: SettlementStatus;
  status: BattleStatus;
  mutationRule: string;
  startsAt: string | null;
  endsAt: string | null;
  mutationRevealsAt: string | null;
  votingStartsAt: string | null;
  votingEndsAt: string | null;
  revealAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  resultPayload: Record<string, unknown> | null;
  minimumPlayers?: number;
  votingSeconds?: number;
  testMode?: boolean;
  themeId?: string | null;
  battlePackId?: string | null;
};

export type BattleStake = {
  id: string;
  battleId: string;
  userId: string;
  walletAddress: string;
  amountLamports: number;
  txSignature: string;
  status: "confirmed" | "paid" | "refunded";
  createdAt: string;
};

export type BattleSettlement = {
  id: string;
  battleId: string;
  txSignature: string;
  grossLamports: number;
  rakeLamports: number;
  payoutLamports: number[];
  createdAt: string;
};

export type BattlePlayer = {
  resident?: string | null;
  id: string;
  battleId: string;
  userId: string;
  displayName: string;
  ready?: boolean;
  readyAt?: string | null;
  joinedAt: string;
};

export type TextFontFamily = "Impact" | "Arial" | "Courier New";

export type PrintStyleId = "spot-ink" | "line-pull" | "stencil-spray" | "stitch" | "slogan-block" | "deep-fry";
export type PrintStyle = {
  id: PrintStyleId;
  version: 1;
  seed: number;
  params: Record<string, number | string>;
};

export type CanvasNode =
  | {
      id: string;
      type: "text";
      text: string;
      x: number;
      y: number;
      fill: string;
      fontSize: number;
      fontFamily?: TextFontFamily;
      strokeEnabled?: boolean;
      rotation: number;
      opacity?: number;
      scaleX?: number;
      scaleY?: number;
      inverted?: boolean;
      grayscale?: boolean;
      style?: PrintStyle;
    }
  | {
      id: string;
      type: "asset";
      materialAssetId?: string;
      assetUrl: string;
      name: string;
      category: AssetCategory;
      x: number;
      y: number;
      width: number;
      height: number;
      rotation: number;
      opacity?: number;
      scaleX?: number;
      scaleY?: number;
      inverted?: boolean;
      grayscale?: boolean;
      style?: PrintStyle;
    };

export type CanvasScene = {
  version: 1;
  width: number;
  height: number;
  background: string;
  nodes: CanvasNode[];
  strokes?: CanvasStroke[];
  deepFryLevel?: 0 | 1 | 2 | 3;
  style?: PrintStyle;
};

export type SeriesScore = {
  displayName: string;
  userId: string;
  wins: number;
};

export type SeriesState = {
  championUserId: string | null;
  roundsPlayed: number;
  scores: SeriesScore[];
  sessionId: string;
  targetWins: number;
};

export type Submission = {
  id: string;
  battleId: string;
  userId: string;
  canvasScene: CanvasScene;
  imageUrl: string;
  submittedAt: string;
};

export type Vote = {
  id: string;
  battleId: string;
  voterId: string;
  submissionId: string;
  medal: Medal;
  points: number;
  createdAt: string;
};

export type BattleMessage = {
  id: string;
  battleId: string;
  userId: string;
  body: string;
  createdAt: string;
};

export type RankedSubmission = {
  submission: Submission;
  player: BattlePlayer | undefined;
  points: number;
  medals: Record<Medal, number>;
};

export type BattleBundle = {
  battle: Battle;
  kit: Kit;
  players: BattlePlayer[];
  submissions: Submission[];
  votes: Vote[];
  messages?: BattleMessage[];
  viewerUserId?: string | null;
  series?: SeriesState;
  stakes?: BattleStake[];
  settlement?: BattleSettlement | null;
};

export type CreateBattleInput = {
  title: string;
  prompt: string;
  durationSeconds: number;
  maxPlayers: number;
  kitId: string;
  themeId?: string;
  isRanked?: boolean;
  isWager?: boolean;
  minimumPlayers?: number;
  votingSeconds?: number;
  testMode?: boolean;
  economyMode?: EconomyMode;
  entryFeeLamports?: number;
  rakeBps?: number;
  escrowAddress?: string | null;
};

export type MaterialAsset = {
  id: string;
  name: string;
  description: string | null;
  fileUrl: string;
  storagePath: string | null;
  thumbnailUrl: string | null;
  fileType: string;
  width: number | null;
  height: number | null;
  hasTransparency: boolean;
  dominantFormat: string | null;
  tags: string[];
  licenseStatus: AssetLicenseStatus;
  safetyStatus: AssetSafetyStatus;
  allowInCasual: boolean;
  allowInRanked: boolean;
  allowInWager: boolean;
  sourceUrl: string | null;
  attributionText: string | null;
  notes: string | null;
  memeticRole: MemeticRole | null;
  memeticSubrole: string | null;
  emotionalEnergy: string[];
  culturalDomains: string[];
  compositionRole: CompositionRole | null;
  recognitionLevel: RecognitionLevel;
  remixabilityScore: number | null;
  legibilityScore: number | null;
  humorPotentialScore: number | null;
  gameplayStatus: GameplayStatus;
  curatorNotes: string | null;
  uploadedBy: string | null;
  // Living Pack Engine stats. Optional because local demo mode keeps them in a
  // separate stats store; treat absent as elo 1200 / battlesSeen 0.
  elo?: number;
  battlesSeen?: number;
  pickRate?: number | null;
  survivalRate?: number | null;
  createdAt: string;
  updatedAt: string;
};

export type AssetEngineStats = {
  materialAssetId: string;
  elo: number;
  battlesSeen: number;
  pickRate: number | null;
  survivalRate: number | null;
};

export type AssetPairStat = {
  assetA: string;
  assetB: string;
  coOccurrences: number;
  weightedWins: number;
  weightedLosses: number;
  chemistryScore: number | null;
  lastSeen: string | null;
  updatedAt: string;
};

export type MaterialAssetFeedback = {
  id: string;
  materialAssetId: string;
  feedbackTags: string[];
  notes: string | null;
  createdAt: string;
};

export type PackQaReview = {
  id: string;
  themeId: string;
  battlePackId: string | null;
  memeticStrength: number;
  usability: number;
  visualQuality: number;
  culturalRelevance: number;
  notes: string | null;
  createdAt: string;
};

export type Theme = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  culturalContext: string | null;
  status: "draft" | "review" | "published" | "archived" | string;
  promptBank: string[];
  mutationRules: string[];
  createdAt: string;
  updatedAt: string;
};

export type ThemeSection = {
  id: string;
  themeId: string;
  name: string;
  slug: string;
  description: string | null;
  sectionType: AssetCategory | string;
  minAssetsPerBattle: number;
  maxAssetsPerBattle: number;
  required: boolean;
  sortOrder: number;
};

export type ThemeSectionAsset = {
  id: string;
  themeSectionId: string;
  materialAssetId: string;
  weight: number;
  enabled: boolean;
  notes: string | null;
  asset?: MaterialAsset;
};

export type ThemeManifest = {
  theme: Theme;
  sections: Array<ThemeSection & { assets: ThemeSectionAsset[] }>;
};

export type BattlePack = {
  id: string;
  battleId: string | null;
  themeId: string;
  generationMode: "all" | "random_seeded" | "curator_selected" | "manual" | "engine_suggested" | string;
  seed: string | null;
  createdAt: string;
};

export type BattlePackAsset = {
  id: string;
  battlePackId: string;
  materialAssetId: string;
  themeSectionId: string;
  sectionName: string;
  sortOrder: number;
  asset?: MaterialAsset;
};

export type AssetAnalysis = {
  id: string;
  materialAssetId: string;
  modelName: string;
  analysisType: string;
  labels: string[];
  description: string | null;
  dominantColors: string[];
  detectedText: string | null;
  hasFace: boolean;
  hasTransparency: boolean;
  visualComplexityScore: number | null;
  remixabilityScore: number | null;
  legibilityScore: number | null;
  safetyNotes: string | null;
  rawOutput: Record<string, unknown>;
  createdAt: string;
};

export type AssetEmbedding = {
  id: string;
  materialAssetId: string;
  modelName: string;
  embedding: unknown;
  createdAt: string;
};

export type BattleAssetUsage = {
  id: string;
  battleId: string;
  submissionId: string;
  userId: string | null;
  materialAssetId: string;
  themeId: string | null;
  battlePackId: string | null;
  sectionName: string | null;
  layerIndex: number;
  x: number;
  y: number;
  width: number | null;
  height: number | null;
  scaleX: number | null;
  scaleY: number | null;
  rotation: number | null;
  opacity: number | null;
  flipX: boolean;
  flipY: boolean;
  filters: Record<string, unknown>;
  usageKind: BattleAssetUsageKind;
  transform?: Record<string, unknown>;
  createdAt: string;
};

export type BattleAssetUsageKind = "submitted" | "picked";

export type SubmissionMetrics = {
  id: string;
  submissionId: string;
  battleId: string;
  userId: string | null;
  themeId: string | null;
  battlePackId: string | null;
  prompt: string | null;
  mutationRule: string | null;
  totalAssetsUsed: number;
  uniqueSectionsUsed: number;
  textLayersCount: number;
  imageLayersCount: number;
  effectsCount: number;
  submittedSecondsBeforeDeadline: number | null;
  finalRank: number | null;
  totalPoints: number;
  goldVotes: number;
  silverVotes: number;
  bronzeVotes: number;
  createdAt: string;
  updatedAt: string;
};

export type AssetPerformanceRollup = {
  id: string;
  materialAssetId: string;
  themeId: string | null;
  timesUsed: number;
  submissionsCount: number;
  winsCount: number;
  podiumsCount: number;
  avgRank: number | null;
  avgPoints: number | null;
  lastUsedAt: string | null;
  updatedAt: string;
};

export type PromptPerformanceRollup = {
  id: string;
  themeId: string | null;
  prompt: string;
  battlesCount: number;
  submissionsCount: number;
  avgCompletionRate: number | null;
  avgVoteSpread: number | null;
  avgPointsPerSubmission: number | null;
  updatedAt: string;
};

export type MutationPerformanceRollup = {
  id: string;
  themeId: string | null;
  mutationRule: string;
  battlesCount: number;
  submissionsCount: number;
  avgCompletionRate: number | null;
  avgVoteSpread: number | null;
  avgPointsPerSubmission: number | null;
  updatedAt: string;
};

export type PromptPerformance = {
  id: string;
  prompt: string;
  themeId: string | null;
  battlesCount: number;
  avgSubmissions: number | null;
  avgVotes: number | null;
  avgCompletionRate: number | null;
  avgVoteSpread: number | null;
  notes: string | null;
  updatedAt: string;
};

export type MutationRulePerformance = {
  id: string;
  mutationRule: string;
  themeId: string | null;
  battlesCount: number;
  avgCompletionRate: number | null;
  avgVoteSpread: number | null;
  notes: string | null;
  updatedAt: string;
};

export const MEME_RELEVANCE_STATUSES = [
  "trending",
  "evergreen",
  "niche",
  "dead",
  "revived",
  "watching",
] as const;

export type MemeRelevanceStatus = (typeof MEME_RELEVANCE_STATUSES)[number];

export const MEME_ASSET_STATUSES = [
  "playable_asset",
  "reference_only",
  "needs_redraw",
  "needs_license",
  "blocked",
] as const;

export type MemeAssetStatus = (typeof MEME_ASSET_STATUSES)[number];

export type MemeDatasetItem = {
  id: string;
  title: string;
  slug: string | null;
  description: string | null;
  originContext: string | null;
  whyItWorks: string | null;
  usagePattern: string | null;
  captionLogic: string | null;
  sourceUrl: string | null;
  sourceName: string | null;
  exampleImageUrl: string | null;
  localReferencePath: string | null;
  tags: string[];
  categories: string[];
  culturalDomains: string[];
  relevanceStatus: MemeRelevanceStatus;
  assetStatus: MemeAssetStatus;
  licenseStatus: AssetLicenseStatus;
  safetyStatus: AssetSafetyStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MemeDatasetExample = {
  id: string;
  memeDatasetItemId: string;
  imageUrl: string | null;
  sourceUrl: string | null;
  captionText: string | null;
  notes: string | null;
  createdAt: string;
};

export type ThemeDatasetReference = {
  id: string;
  themeId: string;
  memeDatasetItemId: string;
  notes: string | null;
  createdAt: string;
  item?: MemeDatasetItem;
};
