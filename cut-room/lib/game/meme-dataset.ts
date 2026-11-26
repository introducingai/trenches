"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { createMaterialAssetFromReference } from "./material-bank";
import type {
  AssetLicenseStatus,
  AssetSafetyStatus,
  MaterialAsset,
  MemeAssetStatus,
  MemeDatasetExample,
  MemeDatasetItem,
  MemeRelevanceStatus,
  ThemeDatasetReference,
} from "./types";

const DATASET_KEY = "meme-surgery:meme-dataset-items-v1";
const DATASET_EXAMPLES_KEY = "meme-surgery:meme-dataset-examples-v1";
const THEME_REFERENCES_KEY = "meme-surgery:theme-dataset-references-v1";

type Row = Record<string, any>;

export type SaveMemeDatasetInput = Partial<MemeDatasetItem> & { title: string };
export type SaveMemeDatasetExampleInput = Partial<MemeDatasetExample> & { memeDatasetItemId: string };

type SeedDatasetTuple = [string, MemeRelevanceStatus, MemeAssetStatus, string[], string, string];

const SEEDED_DATASET_ITEMS: MemeDatasetItem[] = ([
  ["Trollface", "evergreen", "needs_redraw", ["internet_meme"], "Smug escalation face used when a post is baiting, winning too hard, or knowingly cursed.", "Caption usually frames the poster as intentionally causing chaos."],
  ["Wojak", "evergreen", "needs_redraw", ["internet_meme", "crypto_twitter"], "Blank or pained everyman reaction for loss, cope, longing, or emotional market damage.", "Short captions work best: one doomed thought or label does the job."],
  ["Chud", "niche", "needs_redraw", ["internet_meme"], "Aggressive reaction archetype used for crude opposition, rage, or overconfident wrongness.", "Usually paired with an accusation, warning label, or adversarial role."],
  ["Doge", "evergreen", "needs_license", ["internet_meme", "crypto"], "Shiba/doge archetype used for innocent chaos, memecoin absurdity, and faux optimism.", "Fragmented inner monologue or market-label captions carry the joke."],
  ["Pepe", "evergreen", "needs_license", ["internet_meme", "crypto_twitter"], "Highly recognizable reaction character with huge emotional range and strong cultural load.", "Caption logic depends on expression; redraw or rights review required."],
  ["NPC", "niche", "needs_redraw", ["internet_meme"], "Blank repeating character for consensus thinking, protocol bureaucracy, or scripted behavior.", "Works when captions sound automated, official, or procedurally empty."],
  ["Doomer", "evergreen", "needs_redraw", ["internet_meme", "crypto_twitter"], "Bleak reaction archetype for bear markets, failed protocols, and exhaustion.", "Best with a simple failed hope plus one depressing market detail."],
  ["Soyjak", "niche", "needs_redraw", ["internet_meme"], "Exaggerated excitement/reaction face for hype, revelation, or humiliating enthusiasm.", "Often points at a doomed object while captions over-promise."],
  ["Brainrot Creature", "trending", "needs_redraw", ["internet_meme", "brainrot"], "Malformed mascot energy for absurd formats and intentionally degraded taste.", "Works with surreal non sequiturs and cursed official labels."],
  ["Windows Error Popup", "evergreen", "reference_only", ["old_internet", "software"], "Interface failure frame for turning any idea into broken software.", "Caption is strongest when it sounds like a real error dialog."],
  ["Crypto Airdrop Failure", "evergreen", "reference_only", ["crypto"], "Reference format for empty eligibility screens, botched claims, and sybil panic.", "Caption should mimic dashboard copy with one humiliating constraint."],
  ["Rug Pull", "evergreen", "reference_only", ["crypto"], "Core crypto failure pattern: trust, extraction, disappearance.", "Works with before/after framing or official-sounding denial."],
  ["Liquidation Candle", "evergreen", "reference_only", ["crypto", "markets"], "Red vertical chart violence used as villain, disaster, or medical emergency.", "Caption often treats the candle as a living attacker."],
  ["Devs Did Something", "niche", "reference_only", ["crypto_twitter"], "Community shorthand for unexplained protocol breakage or questionable updates.", "Use as an announcement headline or postmortem caption."],
  ["Insufficient Liquidity", "evergreen", "reference_only", ["crypto", "markets"], "Financial failure phrase that doubles as social/cultural absence.", "Punchline swaps money terms into vibe, culture, aura, or community lack."],
] satisfies SeedDatasetTuple[]).map(([title, relevanceStatus, assetStatus, culturalDomains, usagePattern, captionLogic], index) => ({
  id: `seed-meme-${String(index + 1).padStart(2, "0")}`,
  title,
  slug: slugifyMemeTitle(title),
  description: `${title} reference for meme culture analysis. No image is seeded; add or redraw assets manually.`,
  originContext: null,
  whyItWorks: "Recognizable shorthand that compresses a cultural situation into one fast visual or caption move.",
  usagePattern,
  captionLogic,
  sourceUrl: null,
  sourceName: "Manual seed",
  exampleImageUrl: null,
  localReferencePath: null,
  tags: [slugifyMemeTitle(title), "seed-reference"],
  categories: ["template-reference"],
  culturalDomains,
  relevanceStatus,
  assetStatus,
  licenseStatus: "review_required",
  safetyStatus: "review_required",
  notes: "Reference-only seed. Do not scrape or auto-download images; redraw or clear rights before playable use.",
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
}));

function now() {
  return new Date().toISOString();
}

export function slugifyMemeTitle(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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

function writeJson<T>(key: string, value: T) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function mapItem(row: Row): MemeDatasetItem {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug ?? null,
    description: row.description ?? null,
    originContext: row.origin_context ?? null,
    whyItWorks: row.why_it_works ?? null,
    usagePattern: row.usage_pattern ?? null,
    captionLogic: row.caption_logic ?? null,
    sourceUrl: row.source_url ?? null,
    sourceName: row.source_name ?? null,
    exampleImageUrl: row.example_image_url ?? null,
    localReferencePath: row.local_reference_path ?? null,
    tags: row.tags ?? [],
    categories: row.categories ?? [],
    culturalDomains: row.cultural_domains ?? [],
    relevanceStatus: row.relevance_status ?? "watching",
    assetStatus: row.asset_status ?? "reference_only",
    licenseStatus: row.license_status ?? "review_required",
    safetyStatus: row.safety_status ?? "review_required",
    notes: row.notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function itemToRow(item: Partial<MemeDatasetItem>) {
  return {
    title: item.title,
    slug: item.slug,
    description: item.description,
    origin_context: item.originContext,
    why_it_works: item.whyItWorks,
    usage_pattern: item.usagePattern,
    caption_logic: item.captionLogic,
    source_url: item.sourceUrl,
    source_name: item.sourceName,
    example_image_url: item.exampleImageUrl,
    local_reference_path: item.localReferencePath,
    tags: item.tags,
    categories: item.categories,
    cultural_domains: item.culturalDomains,
    relevance_status: item.relevanceStatus,
    asset_status: item.assetStatus,
    license_status: item.licenseStatus,
    safety_status: item.safetyStatus,
    notes: item.notes,
    updated_at: now(),
  };
}

function mapReference(row: Row): ThemeDatasetReference {
  return {
    id: row.id,
    themeId: row.theme_id,
    memeDatasetItemId: row.meme_dataset_item_id,
    notes: row.notes ?? null,
    createdAt: row.created_at,
    item: row.meme_dataset_items ? mapItem(row.meme_dataset_items) : undefined,
  };
}

function mapExample(row: Row): MemeDatasetExample {
  return {
    id: row.id,
    memeDatasetItemId: row.meme_dataset_item_id,
    imageUrl: row.image_url ?? null,
    sourceUrl: row.source_url ?? null,
    captionText: row.caption_text ?? null,
    notes: row.notes ?? null,
    createdAt: row.created_at,
  };
}

function exampleToRow(example: Partial<MemeDatasetExample>) {
  return {
    meme_dataset_item_id: example.memeDatasetItemId,
    image_url: example.imageUrl,
    source_url: example.sourceUrl,
    caption_text: example.captionText,
    notes: example.notes,
  };
}

export function datasetItemCanBecomeMaterial(
  item: Pick<MemeDatasetItem, "assetStatus" | "licenseStatus" | "safetyStatus" | "exampleImageUrl" | "localReferencePath">,
  confirmedRights = false,
) {
  return Boolean(
    (item.exampleImageUrl || item.localReferencePath) &&
    confirmedRights &&
    item.assetStatus !== "blocked" &&
    item.licenseStatus !== "blocked" &&
    item.safetyStatus !== "blocked",
  );
}

export async function getMemeDatasetItems() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const stored = readJson<MemeDatasetItem[]>(DATASET_KEY, []);
    const storedIds = new Set(stored.map((item) => item.id));
    return [...SEEDED_DATASET_ITEMS.filter((item) => !storedIds.has(item.id)), ...stored];
  }
  const { data, error } = await supabase.from("meme_dataset_items").select("*").order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapItem);
}

export async function getMemeDatasetItem(itemId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return (await getMemeDatasetItems()).find((item) => item.id === itemId || item.slug === itemId) ?? null;
  const { data, error } = await supabase.from("meme_dataset_items").select("*").eq("id", itemId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapItem(data) : null;
}

export async function saveMemeDatasetItem(input: SaveMemeDatasetInput) {
  const record: MemeDatasetItem = {
    id: input.id ?? crypto.randomUUID(),
    title: input.title,
    slug: input.slug ?? slugifyMemeTitle(input.title),
    description: input.description ?? null,
    originContext: input.originContext ?? null,
    whyItWorks: input.whyItWorks ?? null,
    usagePattern: input.usagePattern ?? null,
    captionLogic: input.captionLogic ?? null,
    sourceUrl: input.sourceUrl ?? null,
    sourceName: input.sourceName ?? null,
    exampleImageUrl: input.exampleImageUrl ?? null,
    localReferencePath: input.localReferencePath ?? null,
    tags: input.tags ?? [],
    categories: input.categories ?? [],
    culturalDomains: input.culturalDomains ?? [],
    relevanceStatus: input.relevanceStatus ?? "watching",
    assetStatus: input.assetStatus ?? "reference_only",
    licenseStatus: input.licenseStatus ?? "review_required",
    safetyStatus: input.safetyStatus ?? "review_required",
    notes: input.notes ?? null,
    createdAt: input.createdAt ?? now(),
    updatedAt: now(),
  };
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const items = readJson<MemeDatasetItem[]>(DATASET_KEY, []);
    writeJson(DATASET_KEY, [record, ...items.filter((item) => item.id !== record.id)]);
    return record;
  }
  const { data, error } = await supabase
    .from("meme_dataset_items")
    .upsert({ id: record.id, ...itemToRow(record), created_at: record.createdAt }, { onConflict: "id" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Dataset item save failed.");
  return mapItem(data);
}

export async function updateMemeDatasetItem(itemId: string, patch: Partial<MemeDatasetItem>) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const items = readJson<MemeDatasetItem[]>(DATASET_KEY, []);
    const updated = items.map((item) => item.id === itemId ? { ...item, ...patch, updatedAt: now() } : item);
    writeJson(DATASET_KEY, updated);
    const item = updated.find((candidate) => candidate.id === itemId);
    if (!item) throw new Error("Dataset item not found.");
    return item;
  }
  const { data, error } = await supabase
    .from("meme_dataset_items")
    .update(itemToRow(patch))
    .eq("id", itemId)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Dataset item update failed.");
  return mapItem(data);
}

export async function uploadDatasetReferenceImage(itemId: string, file: File) {
  if (!["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"].includes(file.type)) {
    throw new Error("Only image references are accepted.");
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(String(reader.result)));
      reader.addEventListener("error", () => reject(reader.error ?? new Error("Could not read image.")));
      reader.readAsDataURL(file);
    });
    return updateMemeDatasetItem(itemId, { exampleImageUrl: dataUrl, localReferencePath: file.name });
  }
  const storagePath = `meme-dataset/${itemId}/${crypto.randomUUID()}-${file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-")}`;
  const upload = await supabase.storage.from("meme-surgery-assets").upload(storagePath, file, { contentType: file.type });
  if (upload.error) throw new Error(upload.error.message);
  const publicUrl = supabase.storage.from("meme-surgery-assets").getPublicUrl(storagePath).data.publicUrl;
  return updateMemeDatasetItem(itemId, { exampleImageUrl: publicUrl, localReferencePath: storagePath });
}

export async function saveGiphyResultAsDatasetReference(input: {
  title: string;
  giphyUrl: string;
  previewImageUrl: string;
  query: string;
}) {
  return saveMemeDatasetItem({
    title: input.title || input.query,
    description: `GIPHY reference saved from query: ${input.query}`,
    sourceUrl: input.giphyUrl,
    sourceName: "GIPHY",
    exampleImageUrl: input.previewImageUrl,
    tags: ["giphy", input.query].filter(Boolean),
    categories: ["external-reference"],
    relevanceStatus: "watching",
    assetStatus: "reference_only",
    licenseStatus: "review_required",
    safetyStatus: "review_required",
    notes: "Powered by GIPHY. Review rights before converting to playable material.",
  });
}

export async function createMaterialAssetFromDatasetItem(item: MemeDatasetItem, options: { confirmedRights?: boolean } = {}): Promise<MaterialAsset> {
  if (!datasetItemCanBecomeMaterial(item, Boolean(options.confirmedRights))) {
    throw new Error("Confirm rights, provide an image/reference URL, and unblock this item before Material Bank import.");
  }
  return createMaterialAssetFromReference({
    name: item.title,
    description: item.description,
    fileUrl: item.exampleImageUrl ?? item.localReferencePath ?? "",
    thumbnailUrl: item.exampleImageUrl ?? item.localReferencePath ?? "",
    fileType: fileTypeForUrl(item.exampleImageUrl ?? item.localReferencePath ?? ""),
    dominantFormat: "meme_reference",
    tags: [...item.tags, ...item.categories],
    licenseStatus: item.licenseStatus as AssetLicenseStatus,
    safetyStatus: item.safetyStatus as AssetSafetyStatus,
    allowInCasual: true,
    allowInRanked: false,
    allowInWager: false,
    sourceUrl: item.sourceUrl,
    attributionText: item.sourceName ? `Source reference: ${item.sourceName}` : null,
    notes: [
      item.notes,
      item.whyItWorks ? `Why it works: ${item.whyItWorks}` : null,
      item.usagePattern ? `Usage: ${item.usagePattern}` : null,
      item.captionLogic ? `Caption logic: ${item.captionLogic}` : null,
    ].filter(Boolean).join("\n\n") || null,
  });
}

function fileTypeForUrl(url: string) {
  if (url.includes(".svg")) return "image/svg+xml";
  if (url.includes(".webp")) return "image/webp";
  if (url.includes(".gif")) return "image/gif";
  if (url.includes(".jpg") || url.includes(".jpeg")) return "image/jpeg";
  return "image/png";
}

export async function getThemeDatasetReferences(themeId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const refs = readJson<ThemeDatasetReference[]>(THEME_REFERENCES_KEY, []);
    const items = readJson<MemeDatasetItem[]>(DATASET_KEY, []);
    return refs
      .filter((reference) => reference.themeId === themeId)
      .map((reference) => ({ ...reference, item: items.find((item) => item.id === reference.memeDatasetItemId) }));
  }
  const { data, error } = await supabase
    .from("theme_dataset_references")
    .select("*, meme_dataset_items(*)")
    .eq("theme_id", themeId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapReference);
}

export async function getMemeDatasetExamples(itemId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return readJson<MemeDatasetExample[]>(DATASET_EXAMPLES_KEY, []).filter((example) => example.memeDatasetItemId === itemId);
  const { data, error } = await supabase
    .from("meme_dataset_examples")
    .select("*")
    .eq("meme_dataset_item_id", itemId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapExample);
}

export async function saveMemeDatasetExample(input: SaveMemeDatasetExampleInput) {
  const example: MemeDatasetExample = {
    id: input.id ?? crypto.randomUUID(),
    memeDatasetItemId: input.memeDatasetItemId,
    imageUrl: input.imageUrl ?? null,
    sourceUrl: input.sourceUrl ?? null,
    captionText: input.captionText ?? null,
    notes: input.notes ?? null,
    createdAt: input.createdAt ?? now(),
  };
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const examples = readJson<MemeDatasetExample[]>(DATASET_EXAMPLES_KEY, []);
    writeJson(DATASET_EXAMPLES_KEY, [example, ...examples.filter((entry) => entry.id !== example.id)]);
    return example;
  }
  const { data, error } = await supabase
    .from("meme_dataset_examples")
    .upsert({ id: example.id, ...exampleToRow(example), created_at: example.createdAt }, { onConflict: "id" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Dataset example save failed.");
  return mapExample(data);
}

export async function attachDatasetReferenceToTheme(themeId: string, memeDatasetItemId: string, notes: string | null = null) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    const refs = readJson<ThemeDatasetReference[]>(THEME_REFERENCES_KEY, []);
    const existing = refs.find((reference) => reference.themeId === themeId && reference.memeDatasetItemId === memeDatasetItemId);
    if (existing) return existing;
    const reference: ThemeDatasetReference = { id: crypto.randomUUID(), themeId, memeDatasetItemId, notes, createdAt: now() };
    writeJson(THEME_REFERENCES_KEY, [reference, ...refs]);
    return reference;
  }
  const { data, error } = await supabase
    .from("theme_dataset_references")
    .upsert({ theme_id: themeId, meme_dataset_item_id: memeDatasetItemId, notes }, { onConflict: "theme_id,meme_dataset_item_id" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Theme reference attach failed.");
  return mapReference(data);
}
