import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeRoleDistribution,
  inferAssetTaxonomy,
  isGameplayStatus,
  isMemeticRole,
  roleBadgeLabel,
  roleMixWarnings,
} from "./asset-taxonomy";
import type { MaterialAsset } from "./types";

function asset(patch: Partial<MaterialAsset>): MaterialAsset {
  return {
    id: patch.id ?? "asset-1",
    name: patch.name ?? "Test Asset",
    description: null,
    fileUrl: "/asset.svg",
    storagePath: null,
    thumbnailUrl: "/asset.svg",
    fileType: "image/svg+xml",
    width: 256,
    height: 256,
    hasTransparency: true,
    dominantFormat: patch.dominantFormat ?? "svg",
    tags: patch.tags ?? [],
    licenseStatus: patch.licenseStatus ?? "original",
    safetyStatus: patch.safetyStatus ?? "production_safe",
    allowInCasual: true,
    allowInRanked: true,
    allowInWager: false,
    sourceUrl: null,
    attributionText: null,
    notes: null,
    memeticRole: patch.memeticRole ?? null,
    memeticSubrole: patch.memeticSubrole ?? null,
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

describe("asset role taxonomy", () => {
  it("validates role and gameplay enums", () => {
    assert.equal(isMemeticRole("reaction_face"), true);
    assert.equal(isMemeticRole("random_database_label"), false);
    assert.equal(isGameplayStatus("needs_redraw"), true);
    assert.equal(isGameplayStatus("shipping_now"), false);
  });

  it("infers caption, face, and crypto roles from legacy metadata", () => {
    const caption = inferAssetTaxonomy(asset({ name: "LIQUIDITY NOT FOUND", dominantFormat: "text-snippets" }));
    const face = inferAssetTaxonomy(asset({ name: "Crying Holder", dominantFormat: "face-organs" }));
    const symbol = inferAssetTaxonomy(asset({ name: "ETH Diamond Parody", dominantFormat: "crypto-objects", licenseStatus: "brand_reference" }));

    assert.equal(caption.memeticRole, "caption");
    assert.equal(caption.compositionRole, "punchline");
    assert.equal(face.memeticRole, "reaction_face");
    assert.equal(symbol.memeticRole, "crypto_symbol");
    assert.equal(symbol.gameplayStatus, "weak");
  });

  it("calculates role distribution and warning messages for weak mixes", () => {
    const weakAssets = [
      asset({ id: "folder", name: "Folder Icon", memeticRole: "prop", compositionRole: "context", recognitionLevel: "generic", remixabilityScore: 2 }),
      asset({ id: "printer", name: "Printer", memeticRole: "prop", compositionRole: "context", recognitionLevel: "generic", remixabilityScore: 2 }),
      asset({ id: "cup", name: "Coffee Cup", memeticRole: "prop", compositionRole: "context", recognitionLevel: "generic", remixabilityScore: 2 }),
      asset({ id: "badge", name: "Badge", memeticRole: "prop", compositionRole: "context", recognitionLevel: "generic", remixabilityScore: 2 }),
    ];

    const distribution = computeRoleDistribution(weakAssets);
    assert.equal(distribution.props, 4);
    assert.equal(distribution.faces, 0);
    assert.equal(roleBadgeLabel("warning_label"), "FRAME");
    assert.ok(roleMixWarnings(weakAssets).some((warning) => warning.includes("no reaction faces")));
    assert.ok(roleMixWarnings(weakAssets).some((warning) => warning.includes("too many generic objects")));
  });
});
