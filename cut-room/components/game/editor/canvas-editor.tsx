"use client";

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type DragEvent } from "react";
import Konva from "konva";
import { Image as KonvaImage, Layer, Line, Rect, Stage, Text, Transformer } from "react-konva";
import useImage from "use-image";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { PopupDialog } from "@/components/ui/popup-dialog";
import { deepFryCanvas, deepFryCssFilter, type DeepFryLevel } from "@/lib/game/deep-fry";
import type { CanvasNode, CanvasScene, CanvasStroke, Kit, KitAsset } from "@/lib/game/types";
import { textFontStack } from "@/lib/game/text-fonts";
import { editorShortcutAction } from "./editor-shortcuts";
import { CANVAS_HEIGHT, CANVAS_WIDTH, useEditorStore } from "./editor-store";

import { PrintStyleControls } from "./print-style-controls";
import { hasPrintStyle, printProof } from "./print-proof";

export const ASSET_DRAG_MIME = "application/meme-surgery-asset";

export type CanvasEditorHandle = {
  exportPng: (scene?: CanvasScene) => Promise<string>;
  exportSubmissionImage: (scene?: CanvasScene) => Promise<string>;
  serializeScene: () => CanvasScene;
  undoStroke: () => void;
};

export type CanvasEditorProps = {
  brushColor?: string;
  brushSize?: number;
  downloadName?: string;
  drawMode?: boolean;
  deepFryLevel?: DeepFryLevel;
  exportLabel?: string;
  initialScene?: CanvasScene | null;
  kit?: Kit;
  onStrokeCountChange?: (count: number) => void;
  onSceneChange?: (scene: CanvasScene) => void;
  publicMode?: boolean;
  resetLabel?: string;
};

function filterList(node: CanvasNode) {
  return [
    ...(node.inverted ? [Konva.Filters.Invert] : []),
    ...(node.grayscale ? [Konva.Filters.Grayscale] : []),
  ];
}

function AssetLayer({
  node,
  selected,
}: {
  node: Extract<CanvasNode, { type: "asset" }>;
  selected: boolean;
}) {
  const locked = node.category === "backgrounds";
  const [image] = useImage(node.assetUrl, "anonymous");
  const imageRef = useRef<Konva.Image>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const update = useEditorStore((state) => state.update);
  const select = useEditorStore((state) => state.select);

  useEffect(() => {
    if (selected && imageRef.current && transformerRef.current) {
      transformerRef.current.nodes([imageRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selected]);

  useEffect(() => {
    if (!imageRef.current || !image) return;
    imageRef.current.cache();
    imageRef.current.getLayer()?.batchDraw();
  }, [image, node.inverted, node.grayscale]);

  return (
    <>
      <KonvaImage
        draggable={!locked}
        filters={filterList(node)}
        height={node.height}
        image={image}
        offsetX={node.width / 2}
        offsetY={node.height / 2}
        onClick={() => { if (!locked) select(node.id); }}
        onDragStart={() => { if (!locked) select(node.id); }}
        onDragEnd={(event) => update(node.id, { x: event.target.x(), y: event.target.y() })}
        onTap={() => { if (!locked) select(node.id); }}
        onTransformEnd={(event) => {
          const shape = event.target;
          update(node.id, {
            x: shape.x(),
            y: shape.y(),
            rotation: shape.rotation(),
            scaleX: shape.scaleX(),
            scaleY: shape.scaleY(),
          });
        }}
        opacity={node.opacity ?? 1}
        ref={imageRef}
        rotation={node.rotation}
        scaleX={node.scaleX ?? 1}
        scaleY={node.scaleY ?? 1}
        width={node.width}
        x={node.x}
        y={node.y}
      />
      {selected && !locked ? (
        <Transformer
          anchorFill="#8e52ff"
          anchorSize={16}
          anchorStroke="#fffaf0"
          borderStroke="#8e52ff"
          enabledAnchors={[
            "top-left",
            "top-center",
            "top-right",
            "middle-left",
            "middle-right",
            "bottom-left",
            "bottom-center",
            "bottom-right",
          ]}
          flipEnabled
          name="selection-ui"
          ref={transformerRef}
          rotateAnchorOffset={22}
          rotateEnabled
        />
      ) : null}
    </>
  );
}

function TextLayer({
  node,
  selected,
}: {
  node: Extract<CanvasNode, { type: "text" }>;
  selected: boolean;
}) {
  const textRef = useRef<Konva.Text>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const update = useEditorStore((state) => state.update);
  const select = useEditorStore((state) => state.select);

  function requestTextEdit() {
    select(node.id);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("meme-surgery:edit-text", { detail: { id: node.id } }));
    }, 0);
  }

  useEffect(() => {
    if (selected && textRef.current && transformerRef.current) {
      transformerRef.current.nodes([textRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selected]);

  useEffect(() => {
    if (!textRef.current) return;
    textRef.current.cache();
    textRef.current.getLayer()?.batchDraw();
  }, [node.fill, node.fontFamily, node.fontSize, node.grayscale, node.inverted, node.strokeEnabled, node.text]);

  return (
    <>
      <Text
        align="center"
        draggable
        fill={node.fill}
        filters={filterList(node)}
        fontFamily={textFontStack(node.fontFamily)}
        fontSize={node.fontSize}
        fontStyle="bold"
        offsetX={360}
        offsetY={20}
        onClick={() => select(node.id)}
        onDblClick={requestTextEdit}
        onDblTap={requestTextEdit}
        onDragStart={() => select(node.id)}
        onDragEnd={(event) => update(node.id, { x: event.target.x(), y: event.target.y() })}
        onTap={() => select(node.id)}
        onTransformEnd={(event) => {
          const shape = event.target;
          update(node.id, {
            x: shape.x(),
            y: shape.y(),
            rotation: shape.rotation(),
            scaleX: shape.scaleX(),
            scaleY: shape.scaleY(),
          });
        }}
        opacity={node.opacity ?? 1}
        ref={textRef}
        rotation={node.rotation}
        scaleX={node.scaleX ?? 1}
        scaleY={node.scaleY ?? 1}
        stroke={node.strokeEnabled ? "#100b0e" : undefined}
        strokeWidth={node.strokeEnabled ? 3 : 0}
        text={node.text.toUpperCase()}
        width={720}
        x={node.x}
        y={node.y}
      />
      {selected ? (
        <Transformer
          anchorFill="#8e52ff"
          anchorSize={16}
          anchorStroke="#fffaf0"
          borderStroke="#8e52ff"
          enabledAnchors={[
            "top-left",
            "top-center",
            "top-right",
            "middle-left",
            "middle-right",
            "bottom-left",
            "bottom-center",
            "bottom-right",
          ]}
          name="selection-ui"
          ref={transformerRef}
          rotateEnabled
        />
      ) : null}
    </>
  );
}

export const CanvasEditor = forwardRef<CanvasEditorHandle, CanvasEditorProps>(function CanvasEditor(
  {
    brushColor = "#17171a",
    brushSize = 12,
    downloadName = "meme-surgery-preview.png",
    drawMode = false,
    deepFryLevel = 0,
    exportLabel = "Export Preview",
    initialScene = null,
    kit,
    onStrokeCountChange,
    onSceneChange,
    publicMode = false,
    resetLabel = "Clear Table",
  },
  ref,
) {
  const stageRef = useRef<Konva.Stage>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [dragActive, setDragActive] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [strokes, setStrokes] = useState<CanvasStroke[]>(() => initialScene?.strokes ?? []);
  const drawingRef = useRef(false);
  const activeStrokeRef = useRef<string | null>(null);
  const nodes = useEditorStore((state) => state.nodes);
  const background = useEditorStore((state) => state.background);
  const selectedId = useEditorStore((state) => state.selectedId);
  const addAsset = useEditorStore((state) => state.addAsset);
  const center = useEditorStore((state) => state.center);
  const duplicate = useEditorStore((state) => state.duplicate);
  const nudge = useEditorStore((state) => state.nudge);
  const remove = useEditorStore((state) => state.remove);
  const randomSurgery = useEditorStore((state) => state.randomSurgery);
  const mutateAgain = useEditorStore((state) => state.mutateAgain);
  const reset = useEditorStore((state) => state.reset);
  const select = useEditorStore((state) => state.select);
  const sheetStyle = useEditorStore((state) => state.style);
  const scene = useMemo<CanvasScene>(() => ({
    version: 1, width: CANVAS_WIDTH, height: CANVAS_HEIGHT,
    background, nodes, strokes, deepFryLevel, ...(sheetStyle && { style: sheetStyle }),
  }), [background, nodes, strokes, deepFryLevel, sheetStyle]);
  useLayoutEffect(() => {
    onSceneChange?.(scene);
  }, [onSceneChange, scene]);
  const styled = hasPrintStyle(scene);
  const [proofMode, setProofMode] = useState(true);
  const [proof, setProof] = useState<{ scene: CanvasScene; url?: string; error?: string }>();
  const [downloadError, setDownloadError] = useState("");
  useEffect(() => {
    if (!styled || !proofMode) return;
    let active = true;
    const timer = window.setTimeout(() => {
      printProof(scene).then(
        (url) => { if (active) setProof({ scene, url }); },
        (cause) => { if (active) setProof({ scene, error: cause instanceof Error ? cause.message : "Print proof failed." }); },
      );
    }, 200);
    return () => { active = false; window.clearTimeout(timer); };
  }, [proofMode, styled, scene]);

  useEffect(() => {
    onStrokeCountChange?.(strokes.length);
  }, [onStrokeCountChange, strokes.length]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const resize = () => {
      const styles = window.getComputedStyle(host);
      const availableWidth = host.clientWidth - Number.parseFloat(styles.paddingLeft) - Number.parseFloat(styles.paddingRight);
      setScale(Math.min(1, Math.max(0.1, availableWidth / CANVAS_WIDTH)));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    return () => observer.disconnect();
  }, [publicMode]);

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      const active = event.target as HTMLElement | null;
      if (active && (active.isContentEditable || active.closest("input, textarea, select, button, a, dialog, [role=dialog]"))) return;
      const action = editorShortcutAction(event, selectedId);
      if (!action) return;
      event.preventDefault();
      if (action.type === "deselect") select(null);
      else if (selectedId && action.type === "delete") remove(selectedId);
      else if (selectedId && action.type === "duplicate") duplicate(selectedId);
      else if (selectedId && action.type === "nudge") {
        nudge(selectedId, action.x, action.y);
      }
    }
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [duplicate, nudge, remove, select, selectedId]);

  function exportImage(mime: "image/png" | "image/webp", quality?: number) {
    const stage = stageRef.current;
    if (!stage) return "";
    const markers = stage.find(".selection-ui");
    markers.forEach((marker) => marker.hide());
    stage.draw();
    const pixelRatio = Math.max(1, 1 / scale);
    try {
      const rendered = stage.toCanvas({ pixelRatio });
      return deepFryCanvas(rendered, deepFryLevel).toDataURL(mime, quality);
    } finally {
      markers.forEach((marker) => marker.show());
      stage.draw();
    }
  }

  async function exportPng(snapshot = scene) {
    if (hasPrintStyle(snapshot)) return printProof(snapshot);
    return exportImage("image/png");
  }

  async function exportSubmissionImage(snapshot = scene) {
    if (hasPrintStyle(snapshot)) return printProof(snapshot);
    return exportImage("image/webp", deepFryLevel === 3 ? 0.82 : 0.9);
  }

  function undoStroke() {
    setStrokes((current) => current.slice(0, -1));
  }

  useImperativeHandle(ref, () => ({ exportPng, exportSubmissionImage, serializeScene: () => scene, undoStroke }));

  function canvasPointer(stage: Konva.Stage) {
    const pointer = stage.getPointerPosition();
    if (!pointer) return null;
    return { x: pointer.x / scale, y: pointer.y / scale };
  }

  function beginStroke(event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (!drawMode) return;
    event.evt.preventDefault();
    const stage = event.target.getStage();
    if (!stage) return;
    const pointer = canvasPointer(stage);
    if (!pointer) return;
    const id = crypto.randomUUID();
    drawingRef.current = true;
    activeStrokeRef.current = id;
    select(null);
    setStrokes((current) => [...current, { color: brushColor, id, points: [pointer.x, pointer.y], size: brushSize }]);
  }

  function continueStroke(event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (!drawMode || !drawingRef.current || !activeStrokeRef.current) return;
    event.evt.preventDefault();
    const stage = event.target.getStage();
    if (!stage) return;
    const pointer = canvasPointer(stage);
    if (!pointer) return;
    const strokeId = activeStrokeRef.current;
    setStrokes((current) => current.map((stroke) =>
      stroke.id === strokeId ? { ...stroke, points: [...stroke.points, pointer.x, pointer.y] } : stroke,
    ));
  }

  function endStroke() {
    drawingRef.current = false;
    activeStrokeRef.current = null;
  }

  async function downloadPreview() {
    setDownloadError("");
    let dataUrl: string;
    try {
      dataUrl = await exportPng();
    } catch (cause) {
      setDownloadError(cause instanceof Error ? cause.message : "Export failed.");
      return;
    }
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = downloadName;
    link.href = dataUrl;
    link.click();
  }

  function dropAsset(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    const raw = event.dataTransfer.getData(ASSET_DRAG_MIME) || event.dataTransfer.getData("application/meme-surgery-asset");
    if (!raw || !tableRef.current || !kit) return;
    let id: string;
    try { id = (JSON.parse(raw) as KitAsset).id; } catch { return; }
    const asset = kit.assets.find((candidate) => candidate.id === id);
    if (!asset || asset.safetyStatus === "blocked" || asset.licenseStatus === "blocked" || asset.licenseStatus === "do_not_use") return;
    if (asset.category === "backgrounds") { useEditorStore.getState().setBackdrop(asset); return; }
    const rect = tableRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(CANVAS_WIDTH, (event.clientX - rect.left) / scale));
    const y = Math.max(0, Math.min(CANVAS_HEIGHT, (event.clientY - rect.top) / scale));
    addAsset(asset, { x, y });
  }

  function generateRandomSurgery() {
    if (!kit) return;
    if (nodes.length && !window.confirm("Clear the current Surgery Table and begin a random procedure?")) return;
    randomSurgery(kit);
  }

  return (
    <section className={`overflow-hidden ${publicMode ? "" : "machine-panel"}`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-blood/40 bg-theater/70 p-3 ${
        publicMode ? "hidden" : ""
      }`}>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-alert">SURGERY TABLE</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-muted">
            Canvas // {CANVAS_WIDTH} x {CANVAS_HEIGHT} px // Zoom {Math.round(scale * 100)}%
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {kit ? (
            <>
              <ArcadeButton className="px-3 py-2" onClick={generateRandomSurgery} type="button">
                Random Surgery
              </ArcadeButton>
              <ArcadeButton className="px-3 py-2" disabled={!nodes.length} onClick={() => mutateAgain(kit)} type="button" variant="secondary">
                Mutate Again
              </ArcadeButton>
            </>
          ) : null}
          <ArcadeButton className="px-3 py-2" disabled={!selectedId} onClick={() => selectedId && center(selectedId)} type="button" variant="quiet">
            Center Selected
          </ArcadeButton>
          <ArcadeButton className="px-3 py-2" disabled={!nodes.length} onClick={reset} type="button" variant="quiet">
            {resetLabel}
          </ArcadeButton>
          <ArcadeButton className="px-3 py-2" onClick={downloadPreview} type="button" variant="secondary">
            {exportLabel}
          </ArcadeButton>
          <ArcadeButton className="px-3 py-2" onClick={() => setHelpOpen(true)} type="button" variant="quiet">
            Controls
          </ArcadeButton>
        </div>
      </div>
      <PrintStyleControls proof={proofMode} setProof={setProofMode} styled={styled} />
      {downloadError && <p role="alert" className="px-3 py-2 text-alert">{downloadError}</p>}
      <div className={publicMode ? "surgery-canvas-host w-full min-w-0 overflow-hidden p-2 sm:p-3" : "p-3"} ref={canvasHostRef}>
        <div
          className={`editor-canvas-viewport relative mx-0 overflow-hidden rounded-[18px] border bg-white shadow-[0_18px_65px_rgba(0,0,0,.28)] transition xl:mx-auto ${
            dragActive ? "border-[#d6a67f] shadow-[0_0_0_4px_rgba(214,166,127,.22)]" : "border-white/45"
          }`}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={dropAsset}
          ref={tableRef}
          style={{ height: `${CANVAS_HEIGHT * scale}px`, maxWidth: "100%", width: `${CANVAS_WIDTH * scale}px` }}
        >
          {!nodes.length && !strokes.length && background === "#ffffff" ? (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <p className="rounded-full border border-black/20 bg-[#fffaf0]/85 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-black/55 shadow-sm backdrop-blur-sm">
                Choose material or drag it here
              </p>
            </div>
          ) : null}
          <div
            className="deep-fry-preview origin-center transition-[filter] duration-200"
            data-deep-fry={deepFryLevel}
            style={{ filter: deepFryCssFilter(deepFryLevel), height: `${CANVAS_HEIGHT * scale}px`, width: `${CANVAS_WIDTH * scale}px` }}
          >
            <Stage
              height={CANVAS_HEIGHT * scale}
              onMouseMove={continueStroke}
              onMouseDown={(event) => {
                if (drawMode) beginStroke(event);
                else if (event.target === event.target.getStage()) select(null);
              }}
              onMouseLeave={endStroke}
              onMouseUp={endStroke}
              onTouchEnd={endStroke}
              onTouchMove={continueStroke}
              onTouchStart={(event) => {
                if (drawMode) beginStroke(event);
                else if (event.target === event.target.getStage()) select(null);
              }}
              ref={stageRef}
              width={CANVAS_WIDTH * scale}
            >
            <Layer scaleX={scale} scaleY={scale}>
              <Rect fill={background} height={CANVAS_HEIGHT} listening={false} width={CANVAS_WIDTH} />
              {nodes.filter((node) => node.type === "asset" && node.category === "backgrounds").map((node) => (
                <AssetLayer key={node.id} node={node as Extract<CanvasNode, { type: "asset" }>} selected={false} />
              ))}
              {strokes.map((stroke) => (
                <Line
                  key={stroke.id}
                  lineCap="round"
                  lineJoin="round"
                  listening={false}
                  points={stroke.points}
                  stroke={stroke.color}
                  strokeWidth={stroke.size}
                  tension={0.35}
                />
              ))}
              {nodes.filter((node) => node.type !== "asset" || node.category !== "backgrounds").map((node) =>
                node.type === "asset" ? (
                  <AssetLayer key={node.id} node={node} selected={selectedId === node.id} />
                ) : (
                  <TextLayer key={node.id} node={node} selected={selectedId === node.id} />
                ),
              )}
              {drawMode ? (
                <Rect fill="rgba(255,255,255,.001)" height={CANVAS_HEIGHT} name="draw-capture" width={CANVAS_WIDTH} />
              ) : null}
            </Layer>
            </Stage>
          </div>
          {styled && proofMode && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-[#282721] text-bone">
              {proof?.scene === scene && proof.url
                ? <img src={proof.url} alt="Styled print proof" className="h-full w-full object-contain" />
                : <p role="status" className="p-4">{proof?.scene === scene && proof.error ? proof.error : "Printing proof…"}</p>}
            </div>
          )}
        </div>
      </div>
      {helpOpen ? (
        <PopupDialog label="Table controls" className="open:flex items-center justify-center bg-theater/85 p-5" onDismiss={() => setHelpOpen(false)}>
          <div className="machine-panel max-w-lg p-6">
            <div className="mb-5 flex items-center justify-between gap-5">
              <h2 className="text-lg font-bold uppercase tracking-[0.2em] text-bone">Table Controls</h2>
              <ArcadeButton className="px-3 py-2" onClick={() => setHelpOpen(false)} type="button" variant="quiet">
                Close
              </ArcadeButton>
            </div>
            <div className="space-y-3 text-xs uppercase tracking-[0.14em] text-muted">
              {kit ? <p><span className="text-bone">Random Surgery</span> drafts a bounded composition. <span className="text-bone">Mutate Again</span> preserves its backdrop.</p> : null}
              <p>Click an organ in the ORGAN BANK to add it to center. Drag it onto the SURGERY TABLE to place it exactly.</p>
              <p>Corner handles resize. The upper handle rotates.</p>
              <p><span className="text-bone">Delete / Backspace</span> remove selected layer.</p>
              <p><span className="text-bone">Ctrl/Cmd + D</span> duplicate selected layer.</p>
              <p><span className="text-bone">Arrow Keys</span> nudge; hold Shift for ten pixels.</p>
              <p><span className="text-bone">Esc</span> deselect layer.</p>
            </div>
          </div>
        </PopupDialog>
      ) : null}
    </section>
  );
});
