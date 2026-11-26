"use client";

import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";
import { useEditorStore } from "./editor-store";
import { TEXT_FONT_OPTIONS } from "@/lib/game/text-fonts";

export function LayerControls() {
  const nodes = useEditorStore((state) => state.nodes);
  const selectedId = useEditorStore((state) => state.selectedId);
  const select = useEditorStore((state) => state.select);
  const remove = useEditorStore((state) => state.remove);
  const duplicate = useEditorStore((state) => state.duplicate);
  const raise = useEditorStore((state) => state.raise);
  const lower = useEditorStore((state) => state.lower);
  const rotate = useEditorStore((state) => state.rotate);
  const flipHorizontal = useEditorStore((state) => state.flipHorizontal);
  const flipVertical = useEditorStore((state) => state.flipVertical);
  const setOpacity = useEditorStore((state) => state.setOpacity);
  const setScale = useEditorStore((state) => state.setScale);
  const center = useEditorStore((state) => state.center);
  const setText = useEditorStore((state) => state.setText);
  const setTextFill = useEditorStore((state) => state.setTextFill);
  const setTextFontSize = useEditorStore((state) => state.setTextFontSize);
  const setTextFontFamily = useEditorStore((state) => state.setTextFontFamily);
  const toggleTextStroke = useEditorStore((state) => state.toggleTextStroke);
  const toggleInvert = useEditorStore((state) => state.toggleInvert);
  const toggleGrayscale = useEditorStore((state) => state.toggleGrayscale);
  const resetTransform = useEditorStore((state) => state.resetTransform);
  const selected = nodes.find((node) => node.id === selectedId);

  return (
    <Panel label="Selected Layer Controls">
      <div className="mb-5 flex max-h-32 flex-wrap gap-2 overflow-y-auto">
        {[...nodes].reverse().map((node) => (
          <button
            className={`border px-3 py-2 text-[10px] uppercase tracking-[0.12em] transition ${
              selectedId === node.id ? "border-alert bg-alert/10 text-bone" : "border-blood/35 bg-theater text-muted"
            }`}
            key={node.id}
            onClick={() => select(node.id)}
            type="button"
          >
            {node.type === "text" ? `TXT: ${node.text}` : node.name}
          </button>
        ))}
        {!nodes.length ? (
          <p className="w-full border border-dashed border-blood/35 p-3 text-center text-xs text-muted">
            Graft an organ to unlock tools.
          </p>
        ) : null}
      </div>
      {selected ? (
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-[0.14em] text-bone">
            Selected // {selected.type === "text" ? selected.text : selected.name}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <ArcadeButton className="px-2 py-2" onClick={() => remove(selected.id)} type="button" variant="quiet">Delete</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => duplicate(selected.id)} type="button" variant="quiet">Duplicate</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => raise(selected.id)} type="button" variant="quiet">Bring Forward</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => lower(selected.id)} type="button" variant="quiet">Send Backward</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => flipHorizontal(selected.id)} type="button" variant="quiet">Flip H</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => flipVertical(selected.id)} type="button" variant="quiet">Flip V</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => rotate(selected.id, -15)} type="button" variant="quiet">Rotate -15</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => rotate(selected.id, 15)} type="button" variant="quiet">Rotate +15</ArcadeButton>
            <ArcadeButton className="px-2 py-2" onClick={() => center(selected.id)} type="button" variant="quiet">Center</ArcadeButton>
          </div>
          {selected.type === "text" ? (
            <div className="grid gap-3 border border-blood/35 bg-theater/70 p-3 sm:grid-cols-[1fr_160px]">
              <label className="block text-[10px] uppercase tracking-[0.15em] text-muted">
                Text
                <input
                  className="machine-input mt-2 px-2 py-2 text-xs"
                  maxLength={96}
                  onChange={(event) => setText(selected.id, event.target.value)}
                  value={selected.text}
                />
              </label>
              <label className="block text-[10px] uppercase tracking-[0.15em] text-muted">
                Font Size // {selected.fontSize}px
                <input
                  className="mt-2 block w-full accent-[#cb9973]"
                  max={96}
                  min={14}
                  onInput={(event) => setTextFontSize(selected.id, Number(event.currentTarget.value))}
                  step={1}
                  type="range"
                  value={selected.fontSize}
                />
              </label>
              <div className="sm:col-span-2">
                <p className="mb-2 text-[10px] uppercase tracking-[0.15em] text-muted">Font</p>
                <div className="mb-3 flex flex-wrap gap-2">
                  {TEXT_FONT_OPTIONS.map((option) => (
                    <ArcadeButton
                      className="px-3 py-2"
                      key={option.value}
                      onClick={() => setTextFontFamily(selected.id, option.value)}
                      type="button"
                      variant={(selected.fontFamily ?? "Impact") === option.value ? "secondary" : "quiet"}
                    >
                      {option.label}
                    </ArcadeButton>
                  ))}
                </div>
                <p className="mb-2 text-[10px] uppercase tracking-[0.15em] text-muted">Text Color</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["#f4ecdf", "White"],
                    ["#100b0e", "Black"],
                    ["#e6384f", "Red"],
                    ["#f4c84a", "Yellow"],
                  ].map(([color, label]) => (
                    <ArcadeButton
                      className="px-3 py-2"
                      key={color}
                      onClick={() => setTextFill(selected.id, color)}
                      type="button"
                      variant={selected.fill === color ? "secondary" : "quiet"}
                    >
                      {label}
                    </ArcadeButton>
                  ))}
                  <ArcadeButton className="px-3 py-2" onClick={() => toggleTextStroke(selected.id)} type="button" variant={selected.strokeEnabled ? "secondary" : "quiet"}>
                    Outline {selected.strokeEnabled ? "On" : "Off"}
                  </ArcadeButton>
                </div>
              </div>
            </div>
          ) : null}
          <label className="block text-[10px] uppercase tracking-[0.15em] text-muted">
            Opacity // {Math.round((selected.opacity ?? 1) * 100)}%
            <input
              className="mt-2 block w-full accent-[#cb9973]"
              max={1}
              min={0.1}
              onInput={(event) => setOpacity(selected.id, Number(event.currentTarget.value))}
              step={0.05}
              type="range"
              value={selected.opacity ?? 1}
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.15em] text-muted">
            Scale // {Math.round(Math.abs(selected.scaleX ?? 1) * 100)}%
            <input
              className="mt-2 block w-full accent-[#cb9973]"
              max={3}
              min={0.2}
              onInput={(event) => setScale(selected.id, Number(event.currentTarget.value))}
              step={0.05}
              type="range"
              value={Math.abs(selected.scaleX ?? 1)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <ArcadeButton className="px-3 py-2" onClick={() => toggleInvert(selected.id)} type="button" variant={selected.inverted ? "secondary" : "quiet"}>
              Invert {selected.inverted ? "On" : "Off"}
            </ArcadeButton>
            <ArcadeButton className="px-3 py-2" onClick={() => toggleGrayscale(selected.id)} type="button" variant={selected.grayscale ? "secondary" : "quiet"}>
              Grayscale {selected.grayscale ? "On" : "Off"}
            </ArcadeButton>
            <ArcadeButton className="px-3 py-2" onClick={() => resetTransform(selected.id)} type="button" variant="quiet">
              Reset Transform
            </ArcadeButton>
          </div>
        </div>
      ) : (
        <p className="text-xs uppercase tracking-[0.15em] text-muted">Select a placed organ to operate.</p>
      )}
    </Panel>
  );
}
