import assert from "node:assert/strict";
import test from "node:test";
import { useEditorStore } from "../../components/game/editor/editor-store";
import { DEMO_KIT } from "./demo";
import type { PrintStyle } from "./types";
import { validateSharedScene } from "../server/shared-game";

test("layer and sheet treatments survive draft JSON independently", () => {
  const store = useEditorStore.getState();
  store.reset();
  store.addText("SECOND EDITION");
  const layerId = store.serialize().nodes[0].id;
  const line: PrintStyle = { id: "line-pull", version: 1, seed: 1, params: { weight: 4 } };
  const ink: PrintStyle = { id: "spot-ink", version: 1, seed: 0xffffffff, params: {} };
  store.update(layerId, { style: line });
  store.setSheetStyle(ink);
  const saved = JSON.parse(JSON.stringify(store.serialize()));
  assert.equal(validateSharedScene(saved, DEMO_KIT), null);
  store.reset();
  assert.equal(Object.hasOwn(store.serialize(), "style"), false);
  store.hydrate(saved);
  assert.deepEqual(store.serialize(), saved);
  assert.deepEqual(store.serialize().nodes[0].style, line);
  assert.deepEqual(store.serialize().style, ink);
  store.setSheetStyle();
  assert.deepEqual(store.serialize().nodes[0].style, line);
  store.hydrate({ ...saved, nodes: [], style: undefined });
  assert.equal(Object.hasOwn(store.serialize(), "style"), false);
});

test("the shared room rejects unknown treatment versions, parameters and seeds at both scopes", () => {
  const store = useEditorStore.getState();
  store.reset();
  store.addText("Test");
  const scene = store.serialize();
  for (const invalid of [
    { id: "spot-ink", version: 2, seed: 0, params: {} },
    { id: "unpublished", version: 1, seed: 0, params: {} },
    { id: "line-pull", version: 1, seed: 0, params: { weight: 7 } },
    { id: "stitch", version: 1, seed: -1, params: {} },
  ]) {
    const style = invalid as PrintStyle;
    assert.equal(validateSharedScene({ ...scene, style }, DEMO_KIT), "Print style is invalid.");
    assert.equal(validateSharedScene({ ...scene, nodes: [{ ...scene.nodes[0], style }] }, DEMO_KIT), "Print style is invalid.");
  }
});
