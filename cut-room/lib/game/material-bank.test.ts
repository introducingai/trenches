import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeSectionCategory, themeManifestToKit } from "./material-bank";
import type { MaterialAsset, ThemeManifest } from "./types";

function material(id: string, name: string, safetyStatus: MaterialAsset["safetyStatus"] = "production_safe"): MaterialAsset {
  return {
    id,
    name,
    description: null,
    fileUrl: `/material/${id}.svg`,
    storagePath: null,
    thumbnailUrl: `/material/${id}.svg`,
    fileType: "image/svg+xml",
    width: null,
    height: null,
    hasTransparency: true,
    dominantFormat: "svg",
    tags: ["test"],
    licenseStatus: "original",
    safetyStatus,
    allowInCasual: true,
    allowInRanked: safetyStatus === "production_safe",
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole: null,
    memeticSubrole: null,
    emotionalEnergy: [],
    culturalDomains: [],
    compositionRole: null,
    recognitionLevel: "unknown",
    remixabilityScore: null,
    legibilityScore: null,
    humorPotentialScore: null,
    gameplayStatus: "untested",
    curatorNotes: null,
    uploadedBy: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("material bank adapter", () => {
  it("normalizes section archetypes to editor categories", () => {
    assert.equal(normalizeSectionCategory("caption_grafts"), "text-snippets");
    assert.equal(normalizeSectionCategory("chain_organs"), "crypto-objects");
    assert.equal(normalizeSectionCategory("unknown"), "ui-elements");
  });

  it("converts theme sections into a kit the editor can consume", () => {
    const manifest: ThemeManifest = {
      theme: {
        id: "theme",
        title: "Uploaded Test Theme",
        slug: "uploaded-test-theme",
        description: "A material bank theme.",
        culturalContext: "test context",
        status: "published",
        promptBank: ["Test prompt."],
        mutationRules: ["Test mutation."],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      sections: [
        {
          id: "section-backdrops",
          themeId: "theme",
          name: "Backdrops",
          slug: "backdrops",
          description: null,
          sectionType: "backgrounds",
          minAssetsPerBattle: 1,
          maxAssetsPerBattle: 1,
          required: true,
          sortOrder: 0,
          assets: [
            {
              id: "join-1",
              themeSectionId: "section-backdrops",
              materialAssetId: "asset-1",
              weight: 1,
              enabled: true,
              notes: null,
              asset: material("asset-1", "Dark Upload"),
            },
          ],
        },
      ],
    };

    const kit = themeManifestToKit(manifest);
    assert.equal(kit.sourceType, "theme");
    assert.equal(kit.assets[0].sectionName, "Backdrops");
    assert.equal(kit.assets[0].category, "backgrounds");
    assert.equal(kit.assets[0].kind, "background");
    assert.equal(kit.assets[0].assetUrl, "/material/asset-1.svg");
    assert.equal(kit.prompts[0], "Test prompt.");
  });
});
