import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chemistryLabel, scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";
import type { MaterialAsset } from "./types";

function asset(id: string, patch: Partial<MaterialAsset> = {}): MaterialAsset {
  return {
    id,
    name: id,
    description: null,
    fileUrl: `/assets/${id}.svg`,
    storagePath: null,
    thumbnailUrl: `/assets/${id}.svg`,
    fileType: "image/svg+xml",
    width: 512,
    height: 512,
    hasTransparency: true,
    dominantFormat: "svg",
    tags: patch.tags ?? [],
    licenseStatus: patch.licenseStatus ?? "original",
    safetyStatus: patch.safetyStatus ?? "production_safe",
    allowInCasual: true,
    allowInRanked: true,
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole: patch.memeticRole ?? "object",
    memeticSubrole: null,
    emotionalEnergy: patch.emotionalEnergy ?? [],
    culturalDomains: patch.culturalDomains ?? ["crypto"],
    compositionRole: patch.compositionRole ?? "decoration",
    recognitionLevel: patch.recognitionLevel ?? "generic",
    remixabilityScore: patch.remixabilityScore ?? 3,
    legibilityScore: patch.legibilityScore ?? 3,
    humorPotentialScore: patch.humorPotentialScore ?? 3,
    gameplayStatus: patch.gameplayStatus ?? "useful",
    curatorNotes: null,
    uploadedBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const strongPack = [
  asset("backdrop", { memeticRole: "background", compositionRole: "background", recognitionLevel: "generic", remixabilityScore: 4 }),
  asset("frame", { memeticRole: "interface_frame", compositionRole: "frame", recognitionLevel: "generic", remixabilityScore: 4 }),
  asset("face-1", { memeticRole: "reaction_face", compositionRole: "subject", recognitionLevel: "niche_recognizable", humorPotentialScore: 5, remixabilityScore: 5 }),
  asset("face-2", { memeticRole: "character", compositionRole: "subject", recognitionLevel: "niche_recognizable", humorPotentialScore: 5, remixabilityScore: 5 }),
  asset("symbol-1", { memeticRole: "crypto_symbol", compositionRole: "symbol", recognitionLevel: "instantly_recognizable", humorPotentialScore: 4 }),
  asset("object-1", { memeticRole: "market_object", compositionRole: "context", recognitionLevel: "niche_recognizable", humorPotentialScore: 4 }),
  asset("caption-1", { memeticRole: "caption", compositionRole: "punchline", recognitionLevel: "niche_recognizable", humorPotentialScore: 5, remixabilityScore: 5 }),
  asset("caption-2", { memeticRole: "caption", compositionRole: "punchline", recognitionLevel: "niche_recognizable", humorPotentialScore: 5, remixabilityScore: 5 }),
  asset("effect", { memeticRole: "effect", compositionRole: "effect", recognitionLevel: "generic", remixabilityScore: 4 }),
];

describe("meme chemistry scorer", () => {
  it("warns when a pack has no faces", () => {
    const report = scoreAssetListChemistry([
      asset("caption", { memeticRole: "caption", compositionRole: "punchline" }),
      asset("symbol", { memeticRole: "crypto_symbol", compositionRole: "symbol" }),
      asset("backdrop", { memeticRole: "background", compositionRole: "background" }),
    ]);
    assert.ok(report.warnings.some((warning) => warning.includes("no reaction faces")));
    assert.ok(report.suggestions.some((suggestion) => suggestion.includes("reaction faces")));
  });

  it("warns when a pack has no captions", () => {
    const report = scoreAssetListChemistry([
      asset("face-1", { memeticRole: "reaction_face", compositionRole: "subject" }),
      asset("face-2", { memeticRole: "reaction_face", compositionRole: "subject" }),
      asset("symbol", { memeticRole: "crypto_symbol", compositionRole: "symbol" }),
      asset("backdrop", { memeticRole: "background", compositionRole: "background" }),
    ]);
    assert.ok(report.warnings.some((warning) => warning.includes("no strong captions")));
  });

  it("reduces safety score for blocked assets", () => {
    const safe = scoreAssetListChemistry(strongPack);
    const unsafe = scoreAssetListChemistry([
      ...strongPack,
      asset("blocked", { safetyStatus: "blocked", licenseStatus: "blocked" }),
    ]);
    assert.ok(unsafe.safetyScore < safe.safetyScore);
    assert.ok(unsafe.warnings.some((warning) => warning.includes("blocked")));
    assert.equal(chemistryLabel(unsafe.totalScore, unsafe.safetyScore), "Needs Review");
  });

  it("scores a strong role mix higher than a weak generic pack", () => {
    const strong = scoreAssetListChemistry(strongPack);
    const weak = scoreAssetListChemistry([
      asset("prop-1", { memeticRole: "prop", compositionRole: "context", recognitionLevel: "generic", remixabilityScore: 2, humorPotentialScore: 2 }),
      asset("prop-2", { memeticRole: "prop", compositionRole: "context", recognitionLevel: "generic", remixabilityScore: 2, humorPotentialScore: 2 }),
      asset("prop-3", { memeticRole: "object", compositionRole: "decoration", recognitionLevel: "unclear", remixabilityScore: 1, humorPotentialScore: 1 }),
      asset("prop-4", { memeticRole: "object", compositionRole: "decoration", recognitionLevel: "unclear", remixabilityScore: 1, humorPotentialScore: 1 }),
    ]);
    assert.ok(strong.totalScore > weak.totalScore);
    assert.ok(strong.roleMixScore > weak.roleMixScore);
    assert.ok(weak.suggestions.length > 0);
  });
});
