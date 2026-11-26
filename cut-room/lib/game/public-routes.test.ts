import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  chaosPickAssets,
  classifyDockAsset,
  filterDockAssets,
  updateRecentAssetIds,
} from "./public-asset-dock";
import { CHAIN_GOBLIN_KIT, DEMO_KIT } from "./demo";

const root = process.cwd();

describe("public UX route scaffold", () => {
  it("exposes simplified public routes and phase components", () => {
    [
      "app/play/page.tsx",
      "app/battle/[battleId]/page.tsx",
      "app/create/page.tsx",
      "app/test-canvas/page.tsx",
      "app/solo-battle/page.tsx",
      "app/admin/meme-dataset/page.tsx",
      "app/admin/meme-dataset/new/page.tsx",
      "app/admin/meme-dataset/[id]/page.tsx",
      "app/admin/meme-dataset/giphy/page.tsx",
      "app/admin/pack-builder/crypto/page.tsx",
      "app/api/meme-dataset/giphy/search/route.ts",
      "components/public/public-battle-shell.tsx",
      "components/public/in-game-top-bar.tsx",
      "components/public/prompt-mutation-card.tsx",
      "components/public/surgery-canvas.tsx",
      "components/public/dynamic-asset-dock.tsx",
      "components/public/floating-layer-toolbar.tsx",
      "components/public/submit-panel.tsx",
      "components/public/public-voting-grid.tsx",
      "components/public/public-results-view.tsx",
      "components/game/test-canvas-client.tsx",
      "components/game/solo-battle-client.tsx",
      "components/admin/meme-dataset-admin-client.tsx",
      "components/admin/meme-dataset-form-client.tsx",
      "components/admin/meme-dataset-detail-client.tsx",
      "components/admin/giphy-dataset-client.tsx",
      "components/admin/crypto-pack-builder-client.tsx",
    ].forEach((file) => {
      assert.equal(existsSync(join(root, file)), true, `${file} should exist`);
    });
  });

  it("creates battles onto canonical battle id routes", () => {
    const createPage = readFileSync(join(root, "app/create/page.tsx"), "utf8");
    const service = readFileSync(join(root, "lib/game/service.ts"), "utf8");
    assert.match(createPage, /router\.push\(`\/battle\/\$\{battle\.id\}`\)/);
    assert.match(service, /debugBattleCreate\(battle, input\.kitId\)/);
    assert.match(service, /item\.id === battleIdOrRoomCode/);
  });

  it("keeps legacy phase routes as redirects to the public battle shell", () => {
    [
      "app/battle/[battleId]/lobby/page.tsx",
      "app/battle/[battleId]/surgery/page.tsx",
      "app/battle/[battleId]/vote/page.tsx",
      "app/battle/[battleId]/results/page.tsx",
    ].forEach((file) => {
      const source = readFileSync(join(root, file), "utf8");
      assert.match(source, /redirect\(`\/battle\/\$\{battleId\}`\)/, `${file} should redirect to canonical shell`);
    });
  });

  it("exposes test canvas smoke controls and battle error state", () => {
    const testCanvas = readFileSync(join(root, "components/game/test-canvas-client.tsx"), "utf8");
    const battleShell = readFileSync(join(root, "components/public/public-battle-shell.tsx"), "utf8");
    assert.match(testCanvas, /Run Asset Smoke Test/);
    assert.match(testCanvas, /Launch Solo Battle/);
    assert.match(testCanvas, /Generate Random Pack/);
    assert.match(testCanvas, /Suggest Pack/);
    assert.match(battleShell, /Battle Not Found/);
    assert.match(battleShell, /Back to Play/);
  });

  it("exposes solo simulator controls and dev-only battle actions", () => {
    const soloPage = readFileSync(join(root, "app/solo-battle/page.tsx"), "utf8");
    const soloClient = readFileSync(join(root, "components/game/solo-battle-client.tsx"), "utf8");
    const battleShell = readFileSync(join(root, "components/public/public-battle-shell.tsx"), "utf8");
    const service = readFileSync(join(root, "lib/game/service.ts"), "utf8");
    assert.match(soloPage, /notFound\(\)/);
    assert.match(soloClient, /Start Solo Surgery/);
    assert.match(soloClient, /fakeOpponents/);
    assert.match(battleShell, /SOLO TEST MODE/);
    assert.match(battleShell, /Add Fake Submissions/);
    assert.match(battleShell, /Auto-fill Fake Votes/);
    assert.match(service, /createSoloBattle/);
    assert.match(service, /generateFakeSubmission/);
    assert.match(service, /devAutoFillFakeVotes/);
  });

  it("keeps public creation phase focused on prompt timer canvas assets and submit", () => {
    const battleShell = readFileSync(join(root, "components/public/public-battle-shell.tsx"), "utf8");
    const topBar = readFileSync(join(root, "components/public/in-game-top-bar.tsx"), "utf8");
    const promptCard = readFileSync(join(root, "components/public/prompt-mutation-card.tsx"), "utf8");
    const canvas = readFileSync(join(root, "components/public/surgery-canvas.tsx"), "utf8");
    const toolbar = readFileSync(join(root, "components/public/floating-layer-toolbar.tsx"), "utf8");
    const layers = readFileSync(join(root, "components/public/layer-mini-list.tsx"), "utf8");
    assert.match(battleShell, /InGameTopBar/);
    assert.match(battleShell, /SurgeryCanvas/);
    assert.match(battleShell, /DynamicAssetDock/);
    assert.match(topBar, /Meme Surgery/);
    assert.match(topBar, /Focus/);
    assert.match(promptCard, /Mutation in/);
    assert.match(promptCard, /Mutation Revealed/);
    assert.match(canvas, /Surgery Table/);
    assert.match(canvas, /Table Menu/);
    assert.match(toolbar, /Selected:/);
    assert.match(toolbar, /Opacity/);
    assert.match(layers, /Layers/);
    assert.match(layers, /moveLayer/);
  });

  it("guards localStorage quota errors with memory fallback", () => {
    const service = readFileSync(join(root, "lib/game/service.ts"), "utf8");
    assert.match(service, /memoryLocalDb/);
    assert.match(service, /localStorage quota exceeded/);
    assert.match(service, /startsWith\("data:image\/"\)/);
    assert.match(service, /URL\.createObjectURL\(dataUrlBlob\(pngDataUrl\)\)/);
  });

  it("classifies and filters public dock assets", () => {
    const assets = DEMO_KIT.assets.map(classifyDockAsset);
    const captions = filterDockAssets(assets, "captions", "", []);
    const searched = filterDockAssets(assets, "all", "liquidity", []);
    const recent = filterDockAssets(assets, "recent", "", [DEMO_KIT.assets[0].id]);
    assert.ok(captions.every((asset) => asset.friendlyCategory === "captions"));
    assert.ok(searched.some((asset) => asset.name.toLowerCase().includes("liquidity")));
    assert.equal(recent.length, 1);

    const objects = filterDockAssets(CHAIN_GOBLIN_KIT.assets.map(classifyDockAsset), "objects", "", []);
    assert.equal(objects.filter((asset) => asset.category === "crypto-objects").length, 10);

    const memes = filterDockAssets(CHAIN_GOBLIN_KIT.assets.map(classifyDockAsset), "memes", "stickman", []);
    const backgrounds = filterDockAssets(CHAIN_GOBLIN_KIT.assets.map(classifyDockAsset), "backdrops", "grid", []);
    assert.equal(memes.length, 4);
    assert.equal(backgrounds.length, 2);
    assert.ok(memes.every((asset) => asset.allowInWager));
  });

  it("tracks recent assets and chaos-picks different dock sections", () => {
    const assets = DEMO_KIT.assets.map(classifyDockAsset);
    const recent = DEMO_KIT.assets.slice(0, 12).reduce((ids, asset) => updateRecentAssetIds(ids, asset.id), [] as string[]);
    assert.equal(recent.length, 10);
    assert.equal(recent[0], DEMO_KIT.assets[11].id);

    const selected = chaosPickAssets(assets, () => 0);
    assert.equal(selected.length, 3);
    assert.equal(new Set(selected.map((asset) => asset.friendlyCategory)).size, 3);
  });

  it("has demo fallback assets for direct canvas testing", () => {
    assert.ok(DEMO_KIT.assets.length > 0);
    assert.ok(DEMO_KIT.assets.some((asset) => asset.category === "backgrounds"));
    assert.ok(DEMO_KIT.assets.every((asset) => asset.assetUrl || asset.thumbnailUrl));
  });

  it("exposes crypto pack builder flow and kit lab deep link", () => {
    const builder = readFileSync(join(root, "components/admin/crypto-pack-builder-client.tsx"), "utf8");
    const kitLabPage = readFileSync(join(root, "app/kit-lab/page.tsx"), "utf8");
    const helper = readFileSync(join(root, "lib/game/crypto-pack-builder.ts"), "utf8");
    assert.match(builder, /Step 1 \/\/ Theme/);
    assert.match(builder, /Drop PNGs or click/);
    assert.match(builder, /Apply To Uploaded Assets/);
    assert.match(builder, /Create Sections & Assign/);
    assert.match(builder, /Test This Pack/);
    assert.match(kitLabPage, /params\.kit/);
    assert.match(helper, /kitLabUrl/);
  });
});
