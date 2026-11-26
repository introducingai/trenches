import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { editorShortcutAction } from "../../components/game/editor/editor-shortcuts";
import { CANVAS_HEIGHT, CANVAS_WIDTH, smartAssetSize, useEditorStore } from "../../components/game/editor/editor-store";
import { CHAIN_GOBLIN_KIT, DEMO_KIT } from "./demo";

describe("editor operations", () => {
  function assertInsideTable() {
    useEditorStore.getState().nodes.forEach((node) => {
      if (node.type !== "asset" || node.category === "backgrounds") return;
      const radians = (Math.abs(node.rotation) * Math.PI) / 180;
      const width = node.width * Math.abs(node.scaleX ?? 1);
      const height = node.height * Math.abs(node.scaleY ?? 1);
      const halfWidth = (Math.abs(Math.cos(radians)) * width + Math.abs(Math.sin(radians)) * height) / 2;
      const halfHeight = (Math.abs(Math.sin(radians)) * width + Math.abs(Math.cos(radians)) * height) / 2;
      assert.ok(node.x - halfWidth >= 0);
      assert.ok(node.x + halfWidth <= CANVAS_WIDTH);
      assert.ok(node.y - halfHeight >= 0);
      assert.ok(node.y + halfHeight <= CANVAS_HEIGHT);
    });
  }

  it("can graft every Dead Internet Office asset into the table", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    DEMO_KIT.assets.forEach((asset) => useEditorStore.getState().addAsset(asset));
    assert.equal(useEditorStore.getState().nodes.length, DEMO_KIT.assets.length);
  });

  it("can graft every Chain Goblin Starter Pack asset into the table", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    CHAIN_GOBLIN_KIT.assets.forEach((asset) => useEditorStore.getState().addAsset(asset));
    assert.equal(useEditorStore.getState().nodes.length, CHAIN_GOBLIN_KIT.assets.length);
    assert.equal(CHAIN_GOBLIN_KIT.assets.filter((asset) => asset.category === "face-organs").length, 8);
  });

  it("places a dropped organ at its coordinates and applies selection tools", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.addAsset(DEMO_KIT.assets[8], { x: 123, y: 234 });
    const selectedId = useEditorStore.getState().selectedId;
    assert.ok(selectedId);
    assert.deepEqual(
      useEditorStore.getState().nodes.map(({ x, y }) => ({ x, y })),
      [{ x: 123, y: 234 }],
    );

    editor.flipHorizontal(selectedId);
    editor.flipVertical(selectedId);
    editor.rotate(selectedId, 15);
    editor.setOpacity(selectedId, 0.5);
    editor.setScale(selectedId, 1.5);
    editor.toggleInvert(selectedId);
    editor.toggleGrayscale(selectedId);
    let node = useEditorStore.getState().nodes[0];
    assert.equal(node.rotation, 15);
    assert.equal(node.opacity, 0.5);
    assert.equal(node.scaleX, -1.5);
    assert.equal(node.scaleY, -1.5);
    assert.equal(node.inverted, true);
    assert.equal(node.grayscale, true);

    editor.center(selectedId);
    node = useEditorStore.getState().nodes[0];
    assert.deepEqual({ x: node.x, y: node.y }, { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 });
    editor.duplicate(selectedId);
    assert.equal(useEditorStore.getState().nodes.length, 2);
    editor.remove(selectedId);
    assert.equal(useEditorStore.getState().nodes.length, 1);
  });

  it("edits a placed caption without replacing its canvas layer", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.addText("FIRST DRAFT", { fontFamily: "Courier New" });
    const selectedId = useEditorStore.getState().selectedId;
    assert.ok(selectedId);

    editor.setText(selectedId, "LIVE EDIT");
    editor.setTextFontSize(selectedId, 54);
    editor.setTextFontFamily(selectedId, "Arial");
    editor.setTextFill(selectedId, "#a979ff");
    editor.toggleTextStroke(selectedId);

    const node = useEditorStore.getState().nodes[0];
    assert.equal(node.id, selectedId);
    assert.equal(node.type, "text");
    assert.equal(node.text, "LIVE EDIT");
    assert.equal(node.fontSize, 54);
    assert.equal(node.fontFamily, "Arial");
    assert.equal(node.fill, "#a979ff");
    assert.equal(node.strokeEnabled, true);
  });

  it("creates classic meme text with Impact styling by default", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.addText("TOP TEXT");
    const node = useEditorStore.getState().nodes[0];
    assert.equal(node.type, "text");
    assert.equal(node.fontFamily, "Impact");
    assert.equal(node.fill, "#f4ecdf");
    assert.equal(node.strokeEnabled, true);
  });

  it("sizes uploaded raster assets by their real aspect ratio", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.addAsset({
      ...DEMO_KIT.assets[8],
      id: "uploaded-wide-png",
      name: "Uploaded Wide PNG",
      assetUrl: "/uploads/wide.png",
      fileType: "image/png",
      width: 1200,
      height: 600,
    });
    const node = useEditorStore.getState().nodes[0];
    assert.equal(node.type, "asset");
    assert.equal(node.width, Math.round(CANVAS_WIDTH * 0.42));
    assert.equal(node.height, Math.round((CANVAS_WIDTH * 0.42) / 2));
  });

  it("returns sensible smart scales for very large and tiny image assets", () => {
    const large = smartAssetSize({ category: "crypto-objects", width: 3000, height: 1500 });
    assert.ok(large.width <= CANVAS_WIDTH * 0.5);
    assert.equal(large.width / large.height, 2);

    const tiny = smartAssetSize({ category: "office-objects", width: 32, height: 16 });
    assert.ok(tiny.width >= 150);
    assert.equal(tiny.width / tiny.height, 2);
  });

  it("preserves reaction-balloon proportions instead of flattening them like caption strips", () => {
    const balloon = CHAIN_GOBLIN_KIT.assets.find((asset) => asset.name === "Rectangle Speech Balloon");
    assert.ok(balloon);
    const size = smartAssetSize(balloon);
    assert.ok(size.height > 200);
    assert.ok(Math.abs(size.width / size.height - 1.5) < 0.01);
  });

  it("reorders layers directly and through shortcut decisions", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.addAsset(DEMO_KIT.assets[0]);
    editor.addAsset(DEMO_KIT.assets[1]);
    editor.addAsset(DEMO_KIT.assets[2]);
    let nodes = useEditorStore.getState().nodes;
    const firstId = nodes[0].id;
    const lastId = nodes[2].id;

    editor.moveLayer(lastId, 0);
    nodes = useEditorStore.getState().nodes;
    assert.equal(nodes[0].id, lastId);

    const deleteAction = editorShortcutAction({ key: "Backspace" }, firstId);
    assert.deepEqual(deleteAction, { type: "delete" });
    editor.remove(firstId);
    assert.equal(useEditorStore.getState().nodes.some((node) => node.id === firstId), false);

    const duplicateAction = editorShortcutAction({ key: "d", metaKey: true }, lastId);
    assert.deepEqual(duplicateAction, { type: "duplicate" });
    const nudgeAction = editorShortcutAction({ key: "ArrowRight", shiftKey: true }, lastId);
    assert.deepEqual(nudgeAction, { type: "nudge", x: 10, y: 0 });
  });

  it("creates a bounded random surgery with available kit categories", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.randomSurgery(DEMO_KIT, { random: () => 0.33 });
    const nodes = useEditorStore.getState().nodes;
    assert.equal(nodes.filter((node) => node.type === "asset" && node.category === "backgrounds").length, 1);
    assert.equal(nodes.filter((node) => node.type === "asset" && node.category === "effects").length, 1);
    assert.equal(nodes.filter((node) => node.type === "asset" && node.category === "text-snippets").length, 1);
    assertInsideTable();

    editor.randomSurgery(CHAIN_GOBLIN_KIT, { random: () => 0.45 });
    assert.equal(
      useEditorStore.getState().nodes.filter((node) => node.type === "asset" && node.category === "face-organs").length,
      1,
    );
    assertInsideTable();
  });

  it("mutates foreground layers without replacing the current backdrop", () => {
    const editor = useEditorStore.getState();
    editor.reset();
    editor.randomSurgery(DEMO_KIT, { random: () => 0.2 });
    const backdrop = useEditorStore.getState().nodes.find(
      (node) => node.type === "asset" && node.category === "backgrounds",
    );
    assert.ok(backdrop);
    editor.mutateAgain(DEMO_KIT, { random: () => 0.75 });
    const retained = useEditorStore.getState().nodes.find(
      (node) => node.type === "asset" && node.category === "backgrounds",
    );
    assert.equal(retained?.id, backdrop.id);
    assertInsideTable();
  });
});
