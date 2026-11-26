import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assetBadge, isProductionSafeAsset, kitForRoom, kitSafetyWarning, validateKitForRoom } from "./asset-safety";
import { CHAIN_GOBLIN_KIT, DEMO_KIT } from "./demo";

describe("asset safety", () => {
  const safe = DEMO_KIT.assets[0];

  it("marks original demo materials production safe", () => {
    assert.equal(assetBadge(safe).label, "SAFE");
    assert.equal(isProductionSafeAsset(safe), true);
    assert.equal(validateKitForRoom({ ...DEMO_KIT, assets: [safe] }, { isRanked: true, isWager: false }), null);
  });

  it("blocks archive-only assets from ranked and wager rooms", () => {
    const archive = {
      ...safe,
      licenseStatus: "archive_only" as const,
      safetyStatus: "local_only" as const,
      allowInRanked: false,
      allowInWager: false,
    };
    const kit = { ...DEMO_KIT, assets: [archive] };
    assert.equal(assetBadge(archive).label, "ARCHIVE");
    assert.match(kitSafetyWarning(kit) ?? "", /1 archive-only/);
    assert.match(validateKitForRoom(kit, { isRanked: true, isWager: false }) ?? "", /RANKED room blocked/);
    assert.match(validateKitForRoom(kit, { isRanked: false, isWager: true }) ?? "", /WAGER room blocked/);
  });

  it("blocks assets that are not cleared for permanent public results", () => {
    const privateOnly = { ...safe, allowInPublicArchive: false };
    assert.match(
      validateKitForRoom({ ...DEMO_KIT, assets: [privateOnly] }, { isRanked: false, isWager: false }) ?? "",
      /PUBLIC ARCHIVE room blocked/,
    );
  });

  it("keeps supplied crypto marks review-required and out of ranked play", () => {
    const reviewRequired = CHAIN_GOBLIN_KIT.assets.filter((asset) => asset.safetyStatus === "review_required");
    assert.ok(reviewRequired.length >= 22);
    assert.match(kitSafetyWarning(CHAIN_GOBLIN_KIT) ?? "", new RegExp(`${reviewRequired.length} review-required`));
    assert.match(
      validateKitForRoom(CHAIN_GOBLIN_KIT, { isRanked: true, isWager: false }) ?? "",
      /RANKED room blocked/,
    );
  });

  it("omits restricted references from a wager kit instead of blocking its safe assets", () => {
    const wagerKit = kitForRoom(CHAIN_GOBLIN_KIT, { isRanked: false, isWager: true });
    assert.ok(wagerKit.assets.length > 0);
    assert.ok(wagerKit.assets.length < CHAIN_GOBLIN_KIT.assets.length);
    assert.equal(wagerKit.assets.every((asset) => asset.allowInWager && asset.allowInPublicArchive), true);
  });

  it("keeps review-required references in explicit private/devnet test rooms", () => {
    const testingKit = kitForRoom(CHAIN_GOBLIN_KIT, { isRanked: false, isWager: true, testMode: true });
    assert.equal(testingKit.assets.length, CHAIN_GOBLIN_KIT.assets.length);
    assert.ok(testingKit.assets.some((asset) => asset.name.includes("Milady")));
    assert.ok(testingKit.assets.some((asset) => asset.name.includes("BAYC")));
    assert.ok(testingKit.assets.some((asset) => asset.name.includes("Penguin")));
    assert.ok(testingKit.assets.filter((asset) => asset.category === "crypto-objects").length >= 25);
    assert.ok(testingKit.assets.filter((asset) => asset.category === "text-snippets").length >= 14);
    assert.ok(testingKit.assets.filter((asset) => asset.category === "backgrounds").length >= 9);
  });
});
