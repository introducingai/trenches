import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { datasetItemCanBecomeMaterial, slugifyMemeTitle } from "./meme-dataset";
import type { MemeDatasetItem } from "./types";

const root = process.cwd();

function item(overrides: Partial<MemeDatasetItem> = {}): MemeDatasetItem {
  return {
    id: "dataset-1",
    title: "Test Meme",
    slug: "test-meme",
    description: null,
    originContext: null,
    whyItWorks: null,
    usagePattern: null,
    captionLogic: null,
    sourceUrl: null,
    sourceName: null,
    exampleImageUrl: "https://example.com/ref.gif",
    localReferencePath: null,
    tags: [],
    categories: [],
    culturalDomains: [],
    relevanceStatus: "watching",
    assetStatus: "reference_only",
    licenseStatus: "review_required",
    safetyStatus: "review_required",
    notes: null,
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    ...overrides,
  };
}

describe("meme dataset intake", () => {
  it("slugifies meme dataset titles", () => {
    assert.equal(slugifyMemeTitle("DAO Login Screen??"), "dao-login-screen");
  });

  it("only allows cleared playable references to become material assets", () => {
    assert.equal(datasetItemCanBecomeMaterial(item()), false);
    assert.equal(datasetItemCanBecomeMaterial(item({
      assetStatus: "reference_only",
      licenseStatus: "review_required",
      safetyStatus: "review_required",
    }), true), true);
    assert.equal(datasetItemCanBecomeMaterial(item({
      assetStatus: "playable_asset",
      licenseStatus: "blocked",
      safetyStatus: "production_safe",
    }), true), false);
  });

  it("defines dataset schema and reference attachment tables", () => {
    const schema = readFileSync(join(root, "supabase/schema.sql"), "utf8");
    assert.match(schema, /create table if not exists public\.meme_dataset_items/);
    assert.match(schema, /create table if not exists public\.meme_dataset_examples/);
    assert.match(schema, /create table if not exists public\.theme_dataset_references/);
    assert.match(schema, /asset_status in \('playable_asset', 'reference_only', 'needs_redraw', 'needs_license', 'blocked'\)/);
    assert.match(schema, /theme_dataset_references_theme_idx/);
  });

  it("seeds reference-only meme dataset items without images", () => {
    const seed = readFileSync(join(root, "supabase/seed.sql"), "utf8");
    ["Trollface", "Wojak", "Chud", "Doge", "Pepe", "NPC", "Doomer", "Soyjak", "Brainrot Creature", "Windows Error Popup", "Crypto Airdrop Failure", "Rug Pull", "Liquidation Candle", "Devs Did Something", "Insufficient Liquidity"].forEach((title) => {
      assert.match(seed, new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    });
    assert.match(seed, /Reference-only seed\. Do not scrape or auto-download images/);
  });

  it("keeps GIPHY and KYM as reference-first intake flows", () => {
    const route = readFileSync(join(root, "app/api/meme-dataset/giphy/search/route.ts"), "utf8");
    const giphyClient = readFileSync(join(root, "components/admin/giphy-dataset-client.tsx"), "utf8");
    const datasetClient = readFileSync(join(root, "components/admin/meme-dataset-admin-client.tsx"), "utf8");
    const readme = readFileSync(join(root, "README.md"), "utf8");
    assert.match(route, /GIPHY_API_KEY/);
    assert.match(giphyClient, /Powered by GIPHY/);
    assert.match(giphyClient, /reference-only/);
    assert.match(datasetClient, /Confirm you have rights to use this asset in public battles/);
    assert.match(readme, /Do not scrape KnowYourMeme/);
  });

  it("saves GIPHY references as review-required reference_only dataset items", () => {
    const source = readFileSync(join(root, "lib/game/meme-dataset.ts"), "utf8");
    assert.match(source, /sourceName: "GIPHY"/);
    assert.match(source, /assetStatus: "reference_only"/);
    assert.match(source, /licenseStatus: "review_required"/);
    assert.match(source, /safetyStatus: "review_required"/);
  });
});
