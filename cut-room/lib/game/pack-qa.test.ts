import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  clampQaRating,
  generateQaCompositions,
  packQaFixSuggestions,
  packQaSummary,
  sectionCountsForKit,
} from "./pack-qa";
import type { Kit, KitAsset } from "./types";

function asset(id: string, category: KitAsset["category"], name = id): KitAsset {
  return {
    id,
    kitId: "qa-kit",
    name,
    assetUrl: `/${id}.png`,
    kind: category === "backgrounds" ? "background" : "sticker",
    category,
    sortOrder: 0,
    licenseStatus: "original",
    safetyStatus: "production_safe",
    sourceUrl: null,
    attributionText: null,
    notes: null,
    allowInRanked: false,
    allowInWager: false,
    allowInPublicArchive: true,
    tags: [category],
    memeticRole: category === "face-organs" ? "reaction_face" : category === "text-snippets" ? "caption" : category === "backgrounds" ? "background" : "object",
    compositionRole: category === "face-organs" ? "subject" : category === "text-snippets" ? "punchline" : category === "backgrounds" ? "background" : "context",
    recognitionLevel: category === "office-objects" ? "generic" : "niche_recognizable",
    remixabilityScore: 4,
    legibilityScore: 4,
    humorPotentialScore: category === "text-snippets" || category === "face-organs" ? 5 : 3,
    gameplayStatus: "useful",
  };
}

function kit(overrides: KitAsset[] = []): Kit {
  return {
    id: "theme-qa",
    slug: "theme-qa",
    name: "QA Theme",
    description: "QA fixture",
    visualStyle: null,
    licenseType: "material_bank",
    publicationStatus: "draft",
    prompts: [],
    mutationRules: [],
    assets: overrides.length ? overrides : [
      asset("backdrop", "backgrounds"),
      asset("face-a", "face-organs"),
      asset("face-b", "face-organs"),
      asset("caption-a", "text-snippets"),
      asset("caption-b", "text-snippets"),
      asset("symbol", "crypto-objects"),
      asset("object", "office-objects"),
      asset("effect", "effects"),
    ],
  };
}

function seededRandom() {
  let index = 0;
  const values = [0.1, 0.7, 0.25, 0.9, 0.42, 0.58, 0.13, 0.81];
  return () => values[index++ % values.length];
}

test("pack QA generator creates ten compositions with used assets", () => {
  const compositions = generateQaCompositions(kit(), 10, seededRandom());
  assert.equal(compositions.length, 10);
  assert.ok(compositions.every((composition) => composition.layers.length >= 4));
  assert.ok(compositions.every((composition) => composition.assetsUsed.length === composition.layers.length));
});

test("pack QA summary returns role mix, section counts, and chemistry", () => {
  const summary = packQaSummary(kit());
  assert.equal(summary.roleMix.faces, 2);
  assert.equal(summary.roleMix.captions, 2);
  assert.equal(summary.sectionCounts.backgrounds, 1);
  assert.ok(summary.chemistry.totalScore > 50);
});

test("pack QA fix suggestions point out weak role mixes", () => {
  const weakKit = kit([
    asset("object-a", "office-objects"),
    asset("object-b", "office-objects"),
    asset("object-c", "office-objects"),
    asset("object-d", "office-objects"),
  ]);
  const summary = packQaSummary(weakKit);
  const suggestions = packQaFixSuggestions(summary.chemistry, summary.roleMix);
  assert.ok(suggestions.includes("Add more faces."));
  assert.ok(suggestions.includes("Add better captions."));
});

test("pack QA rating clamps to 1-5", () => {
  assert.equal(clampQaRating(0), 1);
  assert.equal(clampQaRating(8), 5);
  assert.equal(clampQaRating(3.6), 4);
});

test("pack QA schema and route are present", () => {
  const schema = readFileSync("supabase/schema.sql", "utf8");
  assert.match(schema, /create table if not exists public\.pack_qa_reviews/);
  assert.match(schema, /ready_for_battles/);
  assert.equal(existsSync("app/admin/pack-qa/page.tsx"), true);
});
