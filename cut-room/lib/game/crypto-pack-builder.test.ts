import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCryptoAssetPatch,
  CRYPTO_PACK_PROMPTS,
  CRYPTO_PACK_SECTIONS,
  cryptoPackQuality,
  kitLabUrl,
  metadataForSection,
} from "./crypto-pack-builder";
import type { MaterialAsset } from "./types";

function asset(id: string, patch: Partial<MaterialAsset> = {}): MaterialAsset {
  return {
    id,
    name: id,
    description: null,
    fileUrl: `/assets/${id}.png`,
    storagePath: null,
    thumbnailUrl: `/assets/${id}.png`,
    fileType: "image/png",
    width: 512,
    height: 512,
    hasTransparency: true,
    dominantFormat: patch.dominantFormat ?? "crypto-objects",
    tags: patch.tags ?? [],
    licenseStatus: patch.licenseStatus ?? "review_required",
    safetyStatus: patch.safetyStatus ?? "review_required",
    allowInCasual: true,
    allowInRanked: false,
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole: patch.memeticRole ?? null,
    memeticSubrole: null,
    emotionalEnergy: patch.emotionalEnergy ?? [],
    culturalDomains: patch.culturalDomains ?? [],
    compositionRole: patch.compositionRole ?? null,
    recognitionLevel: patch.recognitionLevel ?? "unknown",
    remixabilityScore: patch.remixabilityScore ?? null,
    legibilityScore: patch.legibilityScore ?? null,
    humorPotentialScore: patch.humorPotentialScore ?? null,
    gameplayStatus: patch.gameplayStatus ?? "untested",
    curatorNotes: patch.curatorNotes ?? null,
    uploadedBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("crypto culture pack builder", () => {
  it("defines starter prompts and all guided sections", () => {
    assert.ok(CRYPTO_PACK_PROMPTS.includes("Make ETH look like ancient infrastructure."));
    assert.deepEqual(CRYPTO_PACK_SECTIONS.map((section) => section.name), [
      "Chain Symbols",
      "Reaction Faces",
      "Market Objects",
      "Caption Grafts",
      "Interface Frames",
      "Effects",
      "Backdrops",
    ]);
  });

  it("applies chain-symbol bulk metadata defaults", () => {
    const metadata = metadataForSection("chain-symbols");
    const patch = buildCryptoAssetPatch("chain-symbols", metadata);
    assert.equal(patch.memeticRole, "crypto_symbol");
    assert.equal(patch.compositionRole, "symbol");
    assert.deepEqual(patch.culturalDomains, ["crypto"]);
    assert.equal(patch.licenseStatus, "brand_reference");
    assert.equal(patch.safetyStatus, "review_required");
    assert.equal(patch.allowInRanked, false);
    assert.equal(patch.allowInWager, false);
  });

  it("reports role mix and safety warnings for uploaded assets", () => {
    const quality = cryptoPackQuality([
      asset("chain-symbol", { memeticRole: "crypto_symbol", compositionRole: "symbol", tags: ["chain-symbols"], licenseStatus: "brand_reference" }),
      asset("face", { dominantFormat: "face-organs", memeticRole: "reaction_face", compositionRole: "subject", tags: ["reaction-faces"] }),
      asset("caption", { dominantFormat: "text-snippets", memeticRole: "caption", compositionRole: "punchline", tags: ["caption-grafts"] }),
    ]);
    assert.equal(quality.roleMix.symbols, 1);
    assert.equal(quality.roleMix.faces, 1);
    assert.equal(quality.roleMix.captions, 1);
    assert.equal(quality.sectionCounts["chain-symbols"], 1);
    assert.ok(quality.safetyWarnings.some((warning) => warning.includes("brand_reference")));
    assert.ok(quality.recognitionWarnings.length > 0);
  });

  it("builds a kit lab URL for the created theme", () => {
    assert.equal(kitLabUrl("theme 1"), "/kit-lab?kit=theme%201");
  });
});
