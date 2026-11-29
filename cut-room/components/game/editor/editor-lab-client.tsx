"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CanvasEditorHandle } from "./canvas-editor-dynamic";
import { CanvasEditor } from "./canvas-editor-dynamic";
import { useEditorStore } from "./editor-store";
import { TextLayerEditor } from "./text-layer-editor";
import { BrushControls } from "@/components/public/brush-controls";
import { CHAIN_GOBLIN_KIT } from "@/lib/game/demo";
import type { TextFontFamily } from "@/lib/game/types";
import { DEFAULT_TEXT_FONT, TEXT_FONT_OPTIONS } from "@/lib/game/text-fonts";
import { DEEP_FRY_PRESETS, deepFryCssFilter, type DeepFryLevel } from "@/lib/game/deep-fry";
import { LanguageSwitcher } from "@/components/language-provider";
import { ArcadeLink } from "@/components/ui/arcade-button";

type Tool = "images" | "text" | "draw" | "layers" | "fry";

const categories = [
  { id: "memes", label: "Memes" },
  { id: "face-organs", label: "Emoji" },
  { id: "crypto-objects", label: "Objects" },
  { id: "text-snippets", label: "Reactions" },
  { id: "backgrounds", label: "Backgrounds" },
] as const;

const emojiCategories = {
  smileys: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😍", "🥰", "😘", "😎", "🤓", "🧐", "🤔", "🤨", "😐", "🙄", "😏", "😣", "😮", "🤐", "😴", "😛", "😜", "🤪", "🤑", "🤗", "🤭", "🤫", "😬", "🤯", "🥳", "😤", "😡", "🤬", "😈", "💀", "👻", "👽", "🤖", "💩"],
  people: ["👋", "🤚", "✋", "🖖", "👌", "🤌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "☝️", "👍", "👎", "✊", "👊", "👏", "🙌", "🙏", "💪", "👀", "👁️", "🧠", "🫀", "🗣️", "👤", "👥", "🕺", "💃", "🏃", "🧘", "🤦", "🤷"],
  animals: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐔", "🐧", "🐦", "🦄", "🐝", "🦋", "🐌", "🐞", "🐢", "🐍", "🦖", "🐙", "🦀", "🐬", "🦈"],
  food: ["🍏", "🍎", "🍌", "🍉", "🍇", "🍓", "🍒", "🍑", "🍍", "🥝", "🍅", "🥑", "🌶️", "🌽", "🍄", "🍞", "🧀", "🍔", "🍟", "🍕", "🌭", "🌮", "🍿", "🍩", "🍪", "🎂", "🍭", "☕", "🍺", "🍷"],
  activity: ["⚽", "🏀", "🏈", "⚾", "🎾", "🏐", "🎱", "🏓", "🥊", "🎯", "🛹", "🏆", "🥇", "🎮", "🕹️", "🎲", "🎰", "🎭", "🎨", "🎤", "🎧", "🎸", "🎬"],
  travel: ["🚗", "🚕", "🚌", "🏎️", "🚓", "🚑", "🚒", "🚜", "🛵", "🚲", "✈️", "🚀", "🛸", "🚁", "⛵", "🚢", "🗽", "🗼", "🏰", "🏝️", "🌋", "🌍", "🌎", "🌏"],
  objects: ["⌚", "📱", "💻", "⌨️", "🖥️", "📷", "💡", "🔦", "🧯", "💸", "💵", "💰", "💎", "⚖️", "🔧", "🔨", "🪓", "🔪", "💣", "🔫", "🧲", "🧪", "💊", "🚪", "🪑", "🛋️", "🛒", "🎁", "🎈"],
  symbols: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "💯", "💢", "💥", "💫", "💦", "💨", "🔥", "✨", "⭐", "⚡", "☀️", "🌈", "✅", "❌", "⚠️", "🚨", "♻️", "♾️", "🔞", "🔱"],
} as const;

type EmojiCategory = keyof typeof emojiCategories | "meme-faces";

function twemojiUrl(emoji: string) {
  const code = Array.from(emoji).map((character) => character.codePointAt(0)?.toString(16)).filter((value) => value !== "fe0f").join("-");
  return `https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${code}.svg`;
}

export function EditorLabClient() {
  const editorRef = useRef<CanvasEditorHandle>(null);
  const [tool, setTool] = useState<Tool>("images");
  const [category, setCategory] = useState<(typeof categories)[number]["id"]>("memes");
  const [emojiCategory, setEmojiCategory] = useState<EmojiCategory>("smileys");
  const [proofError, setProofError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [brushColor, setBrushColor] = useState("#111111");
  const [brushSize, setBrushSize] = useState(12);
  const [deepFryLevel, setDeepFryLevel] = useState<DeepFryLevel>(0);
  const [textDraft, setTextDraft] = useState("ME AFTER ONE GOOD TRADE");
  const [textFont, setTextFont] = useState<TextFontFamily>(DEFAULT_TEXT_FONT);
  const nodes = useEditorStore((state) => state.nodes);
  const canvasBackground = useEditorStore((state) => state.background);
  const selectedId = useEditorStore((state) => state.selectedId);
  const addAsset = useEditorStore((state) => state.addAsset);
  const fillCanvas = useEditorStore((state) => state.fillCanvas);
  const setBackdrop = useEditorStore((state) => state.setBackdrop);
  const addText = useEditorStore((state) => state.addText);
  const duplicate = useEditorStore((state) => state.duplicate);
  const lower = useEditorStore((state) => state.lower);
  const raise = useEditorStore((state) => state.raise);
  const flipHorizontal = useEditorStore((state) => state.flipHorizontal);
  const remove = useEditorStore((state) => state.remove);
  const select = useEditorStore((state) => state.select);
  const reset = useEditorStore((state) => state.reset);

  useEffect(() => {
    reset();
  }, [reset]);

  const assets = useMemo(() => CHAIN_GOBLIN_KIT.assets.filter((asset) => asset.category === category), [category]);
  const selected = nodes.find((node) => node.id === selectedId);

  function addEmoji(emoji: string) {
    const url = twemojiUrl(emoji);
    addAsset({
      id: `twemoji-${Array.from(emoji).map((character) => character.codePointAt(0)?.toString(16)).join("-")}`,
      kitId: CHAIN_GOBLIN_KIT.id,
      name: emoji,
      assetUrl: url,
      thumbnailUrl: url,
      kind: "sticker",
      category: "face-organs",
      sortOrder: 0,
      licenseStatus: "licensed",
      safetyStatus: "production_safe",
      sourceUrl: "https://github.com/twitter/twemoji",
      attributionText: "Twemoji · CC-BY 4.0",
      notes: null,
      allowInRanked: true,
      allowInWager: true,
      allowInPublicArchive: true,
      tags: ["emoji", emoji],
      width: 360,
      height: 360,
      hasTransparency: true,
    });
  }

  async function submit() {
    setProofError("");
    if (!nodes.length && !strokeCount && canvasBackground === "#ffffff") return;
    try {
      if (await editorRef.current?.exportPng()) setSubmitted(true);
    } catch (cause) {
      setProofError(cause instanceof Error ? cause.message : "Print proof failed.");
    }
  }

  return (
    <main className="editor-lab min-h-[100svh] w-full max-w-full overflow-x-clip text-white">
      <div className="mx-auto w-full max-w-[1500px] overflow-x-clip px-2.5 py-2.5 sm:px-5 lg:py-5">
        <header className="mb-2.5 flex items-center justify-between gap-1.5 rounded-[22px] border border-white/10 bg-[#211f1b]/95 px-3 py-2.5 shadow-2xl sm:gap-3 sm:px-4 sm:py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#eab183]">Meme Surgery</p>
            <strong className="mt-1 block text-lg uppercase text-bone sm:text-xl">Editor sandbox</strong>
          </div>
          <div className="flex items-center justify-end gap-1.5 text-right">
            <LanguageSwitcher compact />
            <span className="rounded-xl border border-[#cb9973]/30 bg-[#cb9973]/10 px-3 py-2 text-[9px] font-black uppercase tracking-[.14em] text-[#e1c5a5]">Sandbox</span>
          </div>
        </header>

        <section className="grid w-full min-w-0 max-w-full gap-3 overflow-x-clip xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0">
            <div className="overflow-hidden rounded-[24px] border border-white/15 bg-[#23221f] p-1 shadow-[0_24px_90px_rgba(0,0,0,.55)] sm:p-1.5">
              <CanvasEditor brushColor={brushColor} brushSize={brushSize} deepFryLevel={deepFryLevel} drawMode={tool === "draw"} kit={CHAIN_GOBLIN_KIT} onStrokeCountChange={setStrokeCount} publicMode ref={editorRef} />
            </div>

            {selected ? (
              <div className="mt-2 grid grid-cols-5 overflow-hidden rounded-2xl border border-white/15 bg-[#23221f] text-[8px] font-bold uppercase tracking-[.05em] sm:text-xs sm:tracking-[.08em]">
                <button className="editor-action" onClick={() => duplicate(selected.id)}>▣ Duplicate</button>
                <button className="editor-action" onClick={() => lower(selected.id)}>← Back</button>
                <button className="editor-action" onClick={() => raise(selected.id)}>Forward →</button>
                <button className="editor-action" onClick={() => flipHorizontal(selected.id)}>◧ Flip</button>
                <button className="editor-action text-[#e1c5a5]" onClick={() => remove(selected.id)}>⌫ Delete</button>
              </div>
            ) : null}
          </div>

          <aside className="grid w-full min-w-0 max-w-full content-start gap-2.5 overflow-x-clip xl:sticky xl:top-5">
            <section className="box-border w-full min-w-0 max-w-full overflow-hidden rounded-[22px] border border-white/12 bg-[#23221f]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/45">Room feed + chat</p>
                  <p className="mt-1 text-xs font-bold text-bone">No active room</p>
                </div>
                <span className="rounded-full bg-[#cb9973]/10 px-2 py-1 text-[9px] font-bold uppercase text-[#e1c5a5]">Sandbox</span>
              </div>
              <div className="p-4">
                <p className="rounded-2xl border border-white/10 bg-white/[.035] px-4 py-5 text-xs leading-relaxed text-white/50">
                  This is local practice. In a live room, this space shows real joins, ready states, submissions, votes, stage changes, and player messages.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <ArcadeLink className="px-2" href="/create">Create room</ArcadeLink>
                  <ArcadeLink className="px-2" href="/play" variant="secondary">Join room</ArcadeLink>
                </div>
              </div>
            </section>

            <section className="box-border w-full min-w-0 max-w-full overflow-hidden rounded-[22px] border border-white/12 bg-[#23221f] p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#eab183]">Shared kit</p><p className="text-[10px] text-white/45">Same assets for every player · Live room catalog</p></div>
              </div>
              {selected?.type !== "text" && tool === "images" ? (
                <>
                  <div className="editor-kit-rail mb-3 flex w-full min-w-0 max-w-full gap-1.5 overflow-x-auto pb-1 xl:grid xl:grid-cols-5 xl:overflow-visible xl:pb-0">
                    {categories.map((entry) => <button className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 text-[10px] font-bold uppercase transition xl:min-w-0 xl:px-1.5 ${category === entry.id ? "border-[#eab183] bg-[#eab183] text-black" : "border-white/10 bg-white/5 text-white/65 hover:border-white/25"}`} key={entry.id} onClick={() => setCategory(entry.id)}>{entry.label}</button>)}
                  </div>
                  {category === "face-organs" ? (
                    <div className="mb-3">
                      <div className="editor-kit-rail mb-2 flex w-full min-w-0 max-w-full gap-1.5 overflow-x-auto pb-1">
                        {([...Object.keys(emojiCategories), "meme-faces"] as EmojiCategory[]).map((entry) => <button className={`shrink-0 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase ${emojiCategory === entry ? "border-[#d6a67f] bg-[#d6a67f] text-white" : "border-white/10 text-white/55"}`} key={entry} onClick={() => setEmojiCategory(entry)}>{entry.replace("-", " ")}</button>)}
                      </div>
                      {emojiCategory !== "meme-faces" ? <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 xl:grid-cols-5">
                        {emojiCategories[emojiCategory].map((emoji) => <button aria-label={`Add ${emoji}`} className="aspect-square min-w-0 rounded-xl border border-white/20 bg-[#e9e1d2] p-2 active:scale-95" key={emoji} onClick={() => addEmoji(emoji)}><img alt="" className="h-full w-full object-contain" loading="lazy" src={twemojiUrl(emoji)} /></button>)}
                      </div> : null}
                    </div>
                  ) : null}
                  <div className={`editor-kit-rail w-full min-w-0 max-w-full snap-x gap-2 overflow-x-auto pb-1.5 ${category === "face-organs" && emojiCategory !== "meme-faces" ? "hidden" : "flex xl:grid xl:grid-cols-3 xl:overflow-visible xl:pb-0"}`}>
                    {category === "backgrounds" ? (
                      <button className="group aspect-square w-[76px] flex-none snap-start overflow-hidden rounded-xl border border-white/25 bg-white p-1.5 shadow-inner transition hover:border-[#d6a67f] sm:w-[94px] xl:w-full" onClick={() => fillCanvas("#ffffff")} title="Use blank white background" type="button">
                        <span className="grid h-full w-full place-items-center rounded-lg border border-dashed border-black/20 text-[9px] font-black uppercase tracking-[.1em] text-black/45">Blank</span>
                      </button>
                    ) : null}
                    {assets.map((asset) => (
                      <button className="group aspect-square w-[76px] flex-none snap-start overflow-hidden rounded-xl border border-white/25 bg-[#e9e1d2] p-1.5 shadow-inner transition hover:border-[#d6a67f] sm:w-[94px] xl:w-full" key={asset.id} onClick={() => asset.category === "backgrounds" ? setBackdrop(asset) : addAsset(asset)} title={`${asset.category === "backgrounds" ? "Use" : "Add"} ${asset.name}`}>
                        <img alt={asset.name} className={`h-full w-full transition group-hover:scale-105 ${asset.category === "backgrounds" ? "rounded-lg object-cover" : "object-contain"}`} src={asset.assetUrl} />
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
              {selected?.type === "text" || tool === "text" ? (
                selected?.type === "text" ? (
                  <TextLayerEditor node={selected} onDone={() => select(null)} />
                ) : (
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black uppercase tracking-[.14em] text-white/50" htmlFor="new-caption">New caption</label>
                    <input id="new-caption" maxLength={96} className="min-h-11 w-full rounded-xl border border-white/15 bg-black/30 p-3 text-sm uppercase outline-none focus:border-[#d6a67f]" onChange={(event) => setTextDraft(event.target.value)} style={{ fontFamily: TEXT_FONT_OPTIONS.find((option) => option.value === textFont)?.stack }} value={textDraft} />
                    <div>
                      <p className="mb-2 text-[9px] font-black uppercase tracking-[.12em] text-white/50">Font</p>
                      <div className="grid grid-cols-3 gap-2">
                        {TEXT_FONT_OPTIONS.map((option) => (
                          <button
                            aria-pressed={textFont === option.value}
                            className={`min-h-12 rounded-xl border px-2 py-2 text-center transition ${textFont === option.value ? "border-[#eab183] bg-[#eab183]/10 text-[#eab183]" : "border-white/15 text-white/70"}`}
                            key={option.value}
                            onClick={() => setTextFont(option.value)}
                            style={{ fontFamily: option.stack }}
                            type="button"
                          >
                            <span className="block text-xs font-bold uppercase">{option.label}</span>
                            <span className="mt-0.5 block font-sans text-[8px] uppercase text-white/35">{option.description}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <button className="w-full rounded-xl bg-[#eab183] p-3 text-xs font-black uppercase text-black" onClick={() => addText(textDraft, { fontFamily: textFont })}>Add text layer</button>
                  </div>
                )
              ) : null}
              {selected?.type !== "text" && tool === "draw" ? (
                <BrushControls
                  color={brushColor}
                  drawMode
                  onColor={setBrushColor}
                  onDrawMode={(active) => { if (!active) setTool("images"); }}
                  onFill={fillCanvas}
                  onSize={setBrushSize}
                  onUndo={() => editorRef.current?.undoStroke()}
                  size={brushSize}
                />
              ) : null}
              {selected?.type !== "text" && tool === "layers" ? <div className="space-y-2">{[...nodes].reverse().map((node, index) => { const locked = node.type === "asset" && node.category === "backgrounds"; return <button className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/20 p-3 text-left text-xs" key={node.id} onClick={() => { if (!locked) useEditorStore.getState().select(node.id); }}><span>{node.type === "text" ? node.text.slice(0, 22) : node.name}{locked ? " · locked" : ""}</span><span className="text-white/35">{nodes.length - index}</span></button>; })}{!nodes.length ? <p className="p-4 text-center text-xs text-white/45">Your layers will appear here.</p> : null}</div> : null}
              {selected?.type !== "text" && tool === "fry" ? (
                <div className="space-y-3">
                  <div><p className="text-[11px] font-black uppercase tracking-[.15em] text-[#eab183]">Deep Fry Lab</p><p className="mt-1 text-[10px] text-white/45">Choose a non-destructive intensity. Export uses the full grain effect.</p></div>
                  <div className="grid grid-cols-2 gap-2">
                    {DEEP_FRY_PRESETS.map((preset) => <button aria-pressed={deepFryLevel === preset.level} className={`rounded-xl border p-2 text-left ${deepFryLevel === preset.level ? "border-[#eab183] bg-[#eab183]/10 text-[#eab183]" : "border-white/10 text-white/60"}`} key={preset.level} onClick={() => setDeepFryLevel(preset.level)}><span className="mb-2 block h-7 rounded-md bg-gradient-to-r from-cyan-300 via-yellow-300 to-red-500" style={{ filter: deepFryCssFilter(preset.level) }} /><b className="block text-[10px] uppercase">{preset.label}</b><small className="text-[9px] text-white/35">{preset.description}</small></button>)}
                  </div>
                </div>
              ) : null}
            </section>
          </aside>
        </section>

        <div className="sticky bottom-0 z-30 -mx-2.5 mt-2.5 bg-gradient-to-t from-[#181715] via-[#181715]/95 to-transparent px-2.5 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-2.5 sm:-mx-5 sm:px-5">
          <nav className="grid grid-cols-5 overflow-hidden rounded-[18px] border border-white/15 bg-[#292722]/95 shadow-2xl backdrop-blur">
            {([['images','▧','Images'],['text','T','Text'],['draw','〰','Draw'],['layers','◇','Layers'],['fry','🍳','Fry']] as const).map(([id, icon, label]) => <button className={`editor-tool ${tool === id ? "bg-[#eab183]/5 text-[#eab183]" : "text-white/65"}`} key={id} onClick={() => { setTool(id); if (id !== "text") select(null); }}><span>{icon}</span>{label}</button>)}
            <button className="editor-tool text-white/65" onClick={() => editorRef.current?.undoStroke()}><span>↶</span>Undo</button>
          </nav>

          {proofError && <p role="alert">{proofError}</p>}
          <button className="relative mt-2.5 w-full overflow-hidden rounded-[18px] border border-white/15 bg-gradient-to-r from-[#a06e4e] to-[#bb8966] px-6 py-4 text-xl font-black uppercase tracking-[.03em] shadow-[0_12px_40px_rgba(125,63,229,.35)] transition hover:brightness-110 disabled:opacity-40" disabled={(!nodes.length && !strokeCount && canvasBackground === "#ffffff") || submitted} onClick={submit}>
            <span aria-hidden className="absolute inset-y-0 left-4 grid place-items-center text-3xl text-[#eab183]">⌁</span>
            {submitted ? "Meme submitted ✓" : "Submit meme"}
            <span aria-hidden className="absolute inset-y-0 right-4 grid place-items-center text-3xl text-[#eab183]">⌁</span>
          </button>
        </div>
      </div>
    </main>
  );
}
