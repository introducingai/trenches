import assert from "node:assert/strict";
import test from "node:test";
import { filterDockAssets, updateRecentAssetIds, type DockAsset } from "./public-asset-dock";
const assets = [
  { id: "a", friendlyCategory: "memes", searchableText: "blue frog reaction" },
  { id: "b", friendlyCategory: "objects", searchableText: "red frog tool" },
  { id: "c", friendlyCategory: "memes", searchableText: "blue cat reaction" },
] as DockAsset[];
test("material search matches all tokens without requiring adjacency", () => {
  assert.deepEqual(filterDockAssets(assets,"all","frog blue",[]).map(x=>x.id),["a"]);
  assert.deepEqual(filterDockAssets(assets,"memes","frog",[]).map(x=>x.id),["a"]);
});
test("recent material order follows actual placement order", () => {
  assert.deepEqual(filterDockAssets(assets,"recent","",["c","a"]).map(x=>x.id),["c","a"]);
  assert.deepEqual(updateRecentAssetIds(["c","a"],"a"),["a","c"]);
});
