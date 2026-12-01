"use client";

import { create } from "zustand";
import type { CanvasNode, CanvasScene, PrintStyle, Kit, KitAsset, TextFontFamily } from "@/lib/game/types";
import { DEFAULT_TEXT_FONT } from "@/lib/game/text-fonts";

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1080;

type Placement = { x: number; y: number };
type AddOptions = { scale?: number };
type AddTextOptions = { fontFamily?: TextFontFamily };
type RandomOptions = { random?: () => number };

type EditorState = {
  style?: PrintStyle;
  setSheetStyle: (style?: PrintStyle) => void;
  background: string;
  nodes: CanvasNode[];
  selectedId: string | null;
  /** Material asset ids ever placed this session, including ones later removed. Feeds pick-rate tracking. */
  placedAssetIds: string[];
  addAsset: (asset: KitAsset, placement?: Placement, options?: AddOptions) => void;
  fillCanvas: (color: string) => void;
  setBackdrop: (asset: KitAsset) => void;
  applyOverlay: (asset: KitAsset) => void;
  addText: (text: string, options?: AddTextOptions) => void;
  setText: (id: string, text: string) => void;
  setTextFill: (id: string, fill: string) => void;
  setTextFontSize: (id: string, fontSize: number) => void;
  setTextFontFamily: (id: string, fontFamily: TextFontFamily) => void;
  toggleTextStroke: (id: string) => void;
  select: (id: string | null) => void;
  update: (id: string, changes: Partial<CanvasNode>) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  center: (id: string) => void;
  nudge: (id: string, x: number, y: number) => void;
  rotate: (id: string, degrees: number) => void;
  flipHorizontal: (id: string) => void;
  flipVertical: (id: string) => void;
  setOpacity: (id: string, opacity: number) => void;
  setScale: (id: string, scale: number) => void;
  toggleInvert: (id: string) => void;
  toggleGrayscale: (id: string) => void;
  resetTransform: (id: string) => void;
  raise: (id: string) => void;
  lower: (id: string) => void;
  moveLayer: (id: string, targetIndex: number) => void;
  randomSurgery: (kit: Kit, options?: RandomOptions) => void;
  mutateAgain: (kit: Kit, options?: RandomOptions) => void;
  reset: () => void;
  hydrate: (scene: CanvasScene) => void;
  serialize: () => CanvasScene;
};

export function smartAssetSize(asset: Pick<KitAsset, "category" | "width" | "height">, fullFrame = false) {
  if (fullFrame) return { width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
  if (asset.category === "text-snippets" && (!asset.width || !asset.height)) return { width: 640, height: 72 };
  const sourceWidth = asset.width ?? (asset.category === "backgrounds" || asset.category === "effects" ? 1200 : 360);
  const sourceHeight = asset.height ?? (asset.category === "backgrounds" || asset.category === "effects" ? 900 : 360);
  const maximumSide = asset.category === "text-snippets"
    ? CANVAS_WIDTH * 0.52
    : asset.category === "backgrounds" || asset.category === "effects"
    ? CANVAS_WIDTH * 0.5
    : CANVAS_WIDTH * 0.42;
  const minimumSide = asset.category === "text-snippets"
    ? 220
    : asset.category === "backgrounds" || asset.category === "effects" ? 320 : 150;
  const largestSide = Math.max(sourceWidth, sourceHeight);
  const scaleDown = maximumSide / largestSide;
  const scaleUp = minimumSide / largestSide;
  const scale = largestSide > maximumSide ? scaleDown : largestSide < minimumSide ? scaleUp : 1;
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

function sizeFor(asset: KitAsset, fullFrame = false) {
  return smartAssetSize(asset, fullFrame);
}

function makeAsset(asset: KitAsset, placement?: Placement, fullFrame = false, options: AddOptions = {}): CanvasNode {
  return {
    id: crypto.randomUUID(),
    type: "asset",
    materialAssetId: asset.id,
    assetUrl: asset.assetUrl,
    name: asset.name,
    category: asset.category,
    x: fullFrame ? CANVAS_WIDTH / 2 : placement?.x ?? CANVAS_WIDTH / 2,
    y: fullFrame ? CANVAS_HEIGHT / 2 : placement?.y ?? CANVAS_HEIGHT / 2,
    ...sizeFor(asset, fullFrame),
    rotation: 0,
    opacity: 1,
    scaleX: options.scale ?? 1,
    scaleY: options.scale ?? 1,
    inverted: false,
    grayscale: false,
  };
}

function randomBetween(minimum: number, maximum: number, random: () => number) {
  return minimum + (maximum - minimum) * random();
}

function randomPick<T>(items: T[], random: () => number) {
  return items.length ? items[Math.min(items.length - 1, Math.floor(random() * items.length))] : undefined;
}

function randomSelection<T>(items: T[], count: number, random: () => number) {
  const remaining = [...items];
  const selected: T[] = [];
  while (remaining.length && selected.length < count) {
    const index = Math.min(remaining.length - 1, Math.floor(random() * remaining.length));
    selected.push(remaining.splice(index, 1)[0]);
  }
  return selected;
}

function usableAssets(kit: Kit) {
  return kit.assets.filter(
    (asset) => asset.safetyStatus !== "blocked" && asset.licenseStatus !== "blocked" && asset.licenseStatus !== "do_not_use",
  );
}

function randomAssetNode(
  asset: KitAsset,
  random: () => number,
  profile: "visual" | "face" | "caption" | "effect",
) {
  const node = makeAsset(asset) as Extract<CanvasNode, { type: "asset" }>;
  const configuration = {
    visual: { minimumScale: 0.68, maximumScale: 1.3, minimumRotation: -20, maximumRotation: 20 },
    face: { minimumScale: 0.75, maximumScale: 1.35, minimumRotation: -14, maximumRotation: 14 },
    caption: { minimumScale: 0.68, maximumScale: 0.94, minimumRotation: -4, maximumRotation: 4 },
    effect: { minimumScale: 0.72, maximumScale: 1.18, minimumRotation: -10, maximumRotation: 10 },
  }[profile];
  const scale = randomBetween(configuration.minimumScale, configuration.maximumScale, random);
  node.rotation = randomBetween(configuration.minimumRotation, configuration.maximumRotation, random);
  node.scaleX = scale;
  node.scaleY = scale;

  const radians = (Math.abs(node.rotation) * Math.PI) / 180;
  const halfWidth = (Math.abs(Math.cos(radians)) * node.width * scale + Math.abs(Math.sin(radians)) * node.height * scale) / 2;
  const halfHeight = (Math.abs(Math.sin(radians)) * node.width * scale + Math.abs(Math.cos(radians)) * node.height * scale) / 2;
  const fit = Math.min(1, (CANVAS_WIDTH / 2 - 12) / halfWidth, (CANVAS_HEIGHT / 2 - 12) / halfHeight);
  node.scaleX *= fit;
  node.scaleY *= fit;

  const boundedHalfWidth = halfWidth * fit;
  const boundedHalfHeight = halfHeight * fit;
  const minimumX = boundedHalfWidth + 10;
  const maximumX = CANVAS_WIDTH - boundedHalfWidth - 10;
  const minimumY = boundedHalfHeight + 10;
  const maximumY = CANVAS_HEIGHT - boundedHalfHeight - 10;
  node.x = randomBetween(minimumX, maximumX, random);
  node.y = profile === "caption"
    ? randomBetween(Math.max(minimumY, CANVAS_HEIGHT * 0.7), maximumY, random)
    : randomBetween(minimumY, maximumY, random);
  return node;
}

function trackPlaced(previous: string[], nodes: CanvasNode[]) {
  const placed = new Set(previous);
  nodes.forEach((node) => {
    if (node.type === "asset" && node.materialAssetId) placed.add(node.materialAssetId);
  });
  return placed.size === previous.length ? previous : Array.from(placed);
}

function randomForeground(kit: Kit, random: () => number) {
  const assets = usableAssets(kit);
  const visualAssets = assets.filter(
    (asset) => !["backgrounds", "face-organs", "effects", "text-snippets"].includes(asset.category),
  );
  const face = randomPick(assets.filter((asset) => asset.category === "face-organs"), random);
  const caption = randomPick(assets.filter((asset) => asset.category === "text-snippets"), random);
  const effect = randomPick(assets.filter((asset) => asset.category === "effects"), random);
  const visualCount = 2 + Math.floor(random() * 3);
  const nodes: CanvasNode[] = randomSelection(visualAssets, visualCount, random).map((asset) =>
    randomAssetNode(asset, random, "visual"),
  );
  if (face) nodes.push(randomAssetNode(face, random, "face"));
  if (effect) nodes.push(randomAssetNode(effect, random, "effect"));
  if (caption) nodes.push(randomAssetNode(caption, random, "caption"));
  return nodes;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  background: "#ffffff",
  nodes: [],
  selectedId: null,
  placedAssetIds: [],
  addAsset: (asset, placement, options) =>
    set((state) => {
      const node = makeAsset(asset, placement, false, options);
      return { nodes: [...state.nodes, node], selectedId: node.id, placedAssetIds: trackPlaced(state.placedAssetIds, [node]) };
    }),
  fillCanvas: (color) =>
    set((state) => ({
      background: color,
      nodes: state.nodes.filter(
        (node) => node.type !== "asset" || node.category !== "backgrounds",
      ),
      selectedId: null,
    })),
  setBackdrop: (asset) =>
    set((state) => {
      const node = makeAsset(asset, undefined, true);
      const retained = state.nodes.filter(
        (existing) => existing.type !== "asset" || existing.category !== "backgrounds",
      );
      return { background: "#ffffff", nodes: [node, ...retained], selectedId: null, placedAssetIds: trackPlaced(state.placedAssetIds, [node]) };
    }),
  applyOverlay: (asset) =>
    set((state) => {
      const node = makeAsset(asset, undefined, true);
      return { nodes: [...state.nodes, node], selectedId: node.id, placedAssetIds: trackPlaced(state.placedAssetIds, [node]) };
    }),
  addText: (text, options) =>
    set((state) => {
      const fontFamily = options?.fontFamily ?? DEFAULT_TEXT_FONT;
      const classicMeme = fontFamily === "Impact";
      const node: CanvasNode = {
        id: crypto.randomUUID(),
        type: "text",
        text: text.trim() || "DIAGNOSIS PENDING",
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT / 2,
        fill: classicMeme ? "#f4ecdf" : "#17171a",
        fontSize: classicMeme ? 54 : 30,
        fontFamily,
        strokeEnabled: classicMeme,
        rotation: 0,
        opacity: 1,
        scaleX: 1,
        scaleY: 1,
        inverted: false,
        grayscale: false,
      };
      return { nodes: [...state.nodes, node], selectedId: node.id };
    }),
  setText: (id, text) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id && node.type === "text" ? { ...node, text } : node,
      ),
    })),
  setTextFill: (id, fill) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id && node.type === "text" ? { ...node, fill } : node,
      ),
    })),
  setTextFontSize: (id, fontSize) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id && node.type === "text" ? { ...node, fontSize } : node,
      ),
    })),
  setTextFontFamily: (id, fontFamily) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id && node.type === "text" ? { ...node, fontFamily } : node,
      ),
    })),
  toggleTextStroke: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id && node.type === "text" ? { ...node, strokeEnabled: !node.strokeEnabled } : node,
      ),
    })),
  setSheetStyle: (style) => set({ style }),
  select: (id) => set({ selectedId: id }),
  update: (id, changes) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? ({ ...node, ...changes } as CanvasNode) : node,
      ),
    })),
  remove: (id) =>
    set((state) => ({
      nodes: state.nodes.filter((node) => node.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),
  duplicate: (id) =>
    set((state) => {
      const source = state.nodes.find((node) => node.id === id);
      if (!source) return state;
      const node = { ...source, id: crypto.randomUUID(), x: source.x + 22, y: source.y + 22 };
      return { nodes: [...state.nodes, node], selectedId: node.id };
    }),
  center: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 } : node,
      ),
    })),
  nudge: (id, x, y) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, x: node.x + x, y: node.y + y } : node,
      ),
    })),
  rotate: (id, degrees) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, rotation: node.rotation + degrees } : node,
      ),
    })),
  flipHorizontal: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, scaleX: -(node.scaleX ?? 1) } : node,
      ),
    })),
  flipVertical: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, scaleY: -(node.scaleY ?? 1) } : node,
      ),
    })),
  setOpacity: (id, opacity) =>
    set((state) => ({
      nodes: state.nodes.map((node) => (node.id === id ? { ...node, opacity } : node)),
    })),
  setScale: (id, scale) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? {
              ...node,
              scaleX: Math.sign(node.scaleX ?? 1) * scale,
              scaleY: Math.sign(node.scaleY ?? 1) * scale,
            }
          : node,
      ),
    })),
  toggleInvert: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, inverted: !node.inverted } : node,
      ),
    })),
  toggleGrayscale: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, grayscale: !node.grayscale } : node,
      ),
    })),
  resetTransform: (id) =>
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? {
              ...node,
              rotation: 0,
              opacity: 1,
              scaleX: 1,
              scaleY: 1,
              inverted: false,
              grayscale: false,
            }
          : node,
      ),
    })),
  raise: (id) =>
    set((state) => {
      const index = state.nodes.findIndex((node) => node.id === id);
      if (index < 0 || index === state.nodes.length - 1) return state;
      const nodes = [...state.nodes];
      [nodes[index], nodes[index + 1]] = [nodes[index + 1], nodes[index]];
      return { nodes };
    }),
  lower: (id) =>
    set((state) => {
      const index = state.nodes.findIndex((node) => node.id === id);
      if (index <= 0 || (state.nodes[index - 1].type === "asset" && (state.nodes[index - 1] as Extract<CanvasNode, { type: "asset" }>).category === "backgrounds")) return state;
      const nodes = [...state.nodes];
      [nodes[index], nodes[index - 1]] = [nodes[index - 1], nodes[index]];
      return { nodes };
    }),
  moveLayer: (id, targetIndex) =>
    set((state) => {
      const index = state.nodes.findIndex((node) => node.id === id);
      if (index < 0) return state;
      const boundedIndex = Math.max(0, Math.min(state.nodes.length - 1, targetIndex));
      if (index === boundedIndex) return state;
      const nodes = [...state.nodes];
      const [node] = nodes.splice(index, 1);
      nodes.splice(boundedIndex, 0, node);
      return { nodes, selectedId: id };
    }),
  randomSurgery: (kit, options) =>
    set((state) => {
      const random = options?.random ?? Math.random;
      const backdrop = randomPick(
        usableAssets(kit).filter((asset) => asset.category === "backgrounds"),
        random,
      );
      const nodes = [
        ...(backdrop ? [makeAsset(backdrop, undefined, true)] : []),
        ...randomForeground(kit, random),
      ];
      return { background: "#ffffff", nodes, selectedId: nodes[nodes.length - 1]?.id ?? null, placedAssetIds: trackPlaced(state.placedAssetIds, nodes) };
    }),
  mutateAgain: (kit, options) =>
    set((state) => {
      const random = options?.random ?? Math.random;
      const backdrops = state.nodes.filter(
        (node) => node.type === "asset" && node.category === "backgrounds",
      );
      const nodes = [...backdrops, ...randomForeground(kit, random)];
      return { nodes, selectedId: nodes[nodes.length - 1]?.id ?? null, placedAssetIds: trackPlaced(state.placedAssetIds, nodes) };
    }),
  reset: () => set({ style: undefined, background: "#ffffff", nodes: [], selectedId: null, placedAssetIds: [] }),
  hydrate: (scene) => set({
    style: scene.style,
    background: scene.background || "#ffffff",
    nodes: scene.nodes,
    selectedId: null,
    placedAssetIds: trackPlaced([], scene.nodes),
  }),
  serialize: () => ({
    version: 1,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    background: get().background,
    ...(get().style && { style: get().style }),
    nodes: get().nodes,
  }),
}));
