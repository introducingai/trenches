import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  assetCuratorUploadDefaults,
  bulkMetadataPatch,
  buildThemeSectionAssignments,
  cryptoCultureThemeTemplateSpec,
  testCanvasUrl,
} from "./asset-curator";
import { scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";
import type { MaterialAsset } from "./types";

function asset(overrides: Partial<MaterialAsset>): MaterialAsset {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    name: overrides.name ?? "Asset",
    description: null,
    fileUrl: "/asset.png",
    storagePath: null,
    thumbnailUrl: "/asset.png",
    fileType: "image/png",
    width: 100,
    height: 100,
    hasTransparency: true,
    dominantFormat: null,
    tags: [],
    licenseStatus: "review_required",
    safetyStatus: "review_required",
    allowInCasual: true,
    allowInRanked: false,
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole: "object",
    memeticSubrole: null,
    emotionalEnergy: [],
    culturalDomains: [],
    compositionRole: "decoration",
    recognitionLevel: "unknown",
    remixabilityScore: 2,
    legibilityScore: 2,
    humorPotentialScore: 2,
    gameplayStatus: "untested",
    curatorNotes: null,
    uploadedBy: null,
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    ...overrides,
  };
}

test("asset curator upload defaults keep PNGs casual-testable and review gated", () => {
  const defaults = assetCuratorUploadDefaults({ name: "reaction.png", type: "image/png" });
  assert.equal(defaults.licenseStatus, "review_required");
  assert.equal(defaults.safetyStatus, "review_required");
  assert.equal(defaults.gameplayStatus, "untested");
  assert.equal(defaults.allowInCasual, true);
  assert.equal(defaults.allowInRanked, false);
});

test("asset curator upload defaults treat JPEG as reference-only until cleared", () => {
  const defaults = assetCuratorUploadDefaults({ name: "source-photo.jpg", type: "image/jpeg" });
  assert.equal(defaults.gameplayStatus, "archive_only");
  assert.equal(defaults.allowInCasual, false);
  assert.match(defaults.curatorNotes ?? "", /reference-only/i);
});

test("bulk metadata patch applies selected fields and appends chips without duplicates", () => {
  const input = asset({ tags: ["crypto"], emotionalEnergy: ["panic"], culturalDomains: ["crypto"] });
  const patch = bulkMetadataPatch(input, {
    memeticRole: "reaction_face",
    compositionRole: "subject",
    gameplayStatus: "useful",
    tagsAppend: ["crypto", "ct"],
    emotionalEnergyAppend: ["panic", "cope"],
    culturalDomainsAppend: ["crypto", "internet_meme"],
  });
  assert.equal(patch.memeticRole, "reaction_face");
  assert.equal(patch.compositionRole, "subject");
  assert.deepEqual(patch.tags, ["crypto", "ct"]);
  assert.deepEqual(patch.emotionalEnergy, ["panic", "cope"]);
  assert.deepEqual(patch.culturalDomains, ["crypto", "internet_meme"]);
});

test("assign selected assets to theme section de-duplicates ids", () => {
  assert.deepEqual(buildThemeSectionAssignments("section-1", ["a", "b", "a"]), [
    { sectionId: "section-1", assetId: "a" },
    { sectionId: "section-1", assetId: "b" },
  ]);
});

test("crypto culture template has required curator sections and starter banks", () => {
  const spec = cryptoCultureThemeTemplateSpec();
  assert.deepEqual(spec.sections.map((section) => section.name), [
    "Chain Symbols",
    "Reaction Faces",
    "Market Objects",
    "Caption Grafts",
    "Interface Frames",
    "Effects",
    "Backdrops",
  ]);
  assert.ok(spec.prompts.some((prompt) => prompt.includes("token")));
  assert.ok(spec.mutationRules.some((rule) => rule.includes("reaction face")));
});

test("chemistry warnings update when assigned assets lack meme roles", () => {
  const report = scoreAssetListChemistry([
    asset({ name: "Generic folder", memeticRole: "object", compositionRole: "decoration", recognitionLevel: "generic" }),
    asset({ name: "Generic stapler", memeticRole: "object", compositionRole: "decoration", recognitionLevel: "generic" }),
  ]);
  assert.ok(report.warnings.some((warning) => warning.includes("no reaction faces")));
  assert.ok(report.warnings.some((warning) => warning.includes("no strong captions")));
});

test("test canvas link encodes theme and selected asset ids", () => {
  assert.equal(testCanvasUrl("theme 1", ["a", "b"]), "/test-canvas?themeId=theme+1&assetIds=a%2Cb");
});

test("schema includes material asset feedback table", () => {
  const schema = readFileSync("supabase/schema.sql", "utf8");
  assert.match(schema, /create table if not exists public\.material_asset_feedback/);
  assert.match(schema, /feedback_tags text\[\] default '\{\}'/);
});
