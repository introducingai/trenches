"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PublicAssetDock } from "@/components/game/public/PublicAssetDock";
import { PublicCanvasStage } from "@/components/public/public-canvas-stage";
import { ArcadeButton, ArcadeLink } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import type { CanvasEditorHandle } from "@/components/game/editor/canvas-editor-dynamic";
import { useEditorStore } from "@/components/game/editor/editor-store";
import { ensureGuestUser } from "@/lib/game/guest";
import { backendLabel } from "@/lib/game/service";
import { generateBattlePack } from "@/lib/game/battle-pack-generator";
import {
  getThemeManifest,
  getThemes,
  saveTheme,
  themeManifestToKit,
} from "@/lib/game/material-bank";
import { saveMaterialAssetFeedback } from "@/lib/game/asset-curator";
import { suggestBattlePack } from "@/lib/intelligence/suggest-pack";
import {
  generateQaCompositions,
  materialAssetsFromKit,
  packQaFixSuggestions,
  packQaSummary,
  savePackQaReview,
  type PackQaComposition,
  type PackQaCompositionTag,
  type PackQaMode,
  type PackQaAssetFeedbackTag,
} from "@/lib/game/pack-qa";
import { scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";
import type { Kit, Theme, ThemeManifest } from "@/lib/game/types";

function sectionSubsetKit(manifest: ThemeManifest, sectionId: string): Kit {
  return themeManifestToKit({
    ...manifest,
    sections: manifest.sections.filter((section) => section.id === sectionId),
  });
}

function scoreLabel(score: number) {
  if (score >= 82) return "Strong";
  if (score >= 65) return "Good";
  if (score >= 45) return "Experimental";
  return "Needs Fixes";
}

function RatingInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block rounded-xl border border-blood/35 bg-theater p-3">
      <span className="machine-label mb-2 block">{label}</span>
      <select className="machine-input px-2 py-2 text-xs" onChange={(event) => onChange(Number(event.target.value))} value={value}>
        {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}
      </select>
    </label>
  );
}

function CompositionPreview({
  composition,
  ratings,
  onToggleRating,
  onAssetFeedback,
}: {
  composition: PackQaComposition;
  ratings: string[];
  onToggleRating: (tag: PackQaCompositionTag) => void;
  onAssetFeedback: (assetId: string, tag: PackQaAssetFeedbackTag) => void;
}) {
  return (
    <article className="rounded-2xl border border-blood/35 bg-theater p-3">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-blood/40 bg-[#100b0e]">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(159,29,53,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(159,29,53,0.2)_1px,transparent_1px)] bg-[size:24px_24px]" />
        {composition.layers.map((layer) => (
          <img
            alt={layer.name}
            className="absolute object-contain"
            key={`${composition.id}-${layer.zIndex}-${layer.assetId}`}
            src={layer.url}
            style={{
              height: `${layer.height}%`,
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
              width: `${layer.width}%`,
              zIndex: layer.zIndex,
            }}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {(["funny", "usable", "boring", "incoherent", "too_ugly", "strong"] as const).map((tag) => (
          <button
            className={`rounded-full border px-2 py-1 text-[9px] uppercase tracking-[0.1em] ${
              ratings.includes(tag) ? "border-alert bg-alert text-theater" : "border-blood/35 text-muted hover:border-alert hover:text-alert"
            }`}
            key={tag}
            onClick={() => onToggleRating(tag)}
            type="button"
          >
            {tag.replace("_", " ")}
          </button>
        ))}
      </div>
      <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
        {composition.assetsUsed.map((asset) => (
          <div className="rounded-xl border border-blood/30 bg-black/20 p-2" key={asset.id}>
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.11em] text-bone">{asset.name}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {(["carried", "useless", "clashed", "funny", "needs_redraw"] as const).map((tag) => (
                <button
                  className="rounded border border-blood/35 px-1.5 py-1 text-[8px] uppercase tracking-[0.1em] text-muted hover:border-alert hover:text-alert"
                  key={tag}
                  onClick={() => onAssetFeedback(asset.id, tag)}
                  type="button"
                >
                  {tag.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

export function PackQaClient() {
  const editorRef = useRef<CanvasEditorHandle>(null);
  const resetEditor = useEditorStore((state) => state.reset);
  const randomSurgery = useEditorStore((state) => state.randomSurgery);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [manifests, setManifests] = useState<Record<string, ThemeManifest>>({});
  const [selectedThemeId, setSelectedThemeId] = useState("");
  const [packMode, setPackMode] = useState<PackQaMode>("all");
  const [sectionId, setSectionId] = useState("");
  const [kit, setKit] = useState<Kit | null>(null);
  const [battlePackId, setBattlePackId] = useState<string | null>(null);
  const [packNotice, setPackNotice] = useState<string | null>(null);
  const [compositions, setCompositions] = useState<PackQaComposition[]>([]);
  const [compositionRatings, setCompositionRatings] = useState<Record<string, string[]>>({});
  const [review, setReview] = useState({
    memeticStrength: 3,
    usability: 3,
    visualQuality: 3,
    culturalRelevance: 3,
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTheme = useMemo(() => themes.find((theme) => theme.id === selectedThemeId) ?? null, [selectedThemeId, themes]);
  const manifest = useMemo(() => selectedThemeId ? manifests[selectedThemeId] ?? null : null, [manifests, selectedThemeId]);
  const sections = useMemo(() => manifest?.sections ?? [], [manifest]);
  const summary = useMemo(() => kit ? packQaSummary(kit) : null, [kit]);
  const materialAssets = useMemo(() => kit ? materialAssetsFromKit(kit) : [], [kit]);
  const chemistry = useMemo(() => materialAssets.length ? scoreAssetListChemistry(materialAssets) : null, [materialAssets]);
  const fixSuggestions = useMemo(() => summary && chemistry ? packQaFixSuggestions(chemistry, summary.roleMix) : [], [chemistry, summary]);

  async function refreshThemes() {
    const nextThemes = await getThemes();
    const nextManifests: Record<string, ThemeManifest> = {};
    await Promise.all(nextThemes.map(async (theme) => {
      const nextManifest = await getThemeManifest(theme.id).catch(() => null);
      if (nextManifest) nextManifests[theme.id] = nextManifest;
    }));
    setThemes(nextThemes);
    setManifests(nextManifests);
    setSelectedThemeId((current) => current || nextThemes[0]?.id || "");
  }

  useEffect(() => {
    ensureGuestUser().catch(() => undefined);
    refreshThemes().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load themes."));
  }, []);

  useEffect(() => {
    if (!sectionId && sections[0]?.id) setSectionId(sections[0].id);
  }, [sectionId, sections]);

  async function loadPack() {
    if (!selectedThemeId || !manifest) return;
    setBusy(true);
    setError(null);
    try {
      let nextKit: Kit;
      let nextPackId: string | null = null;
      let notice = "";
      if (packMode === "random") {
        const generated = await generateBattlePack({ battleId: null, themeId: selectedThemeId, mode: "random_seeded", entryMode: "casual" });
        nextKit = generated.kit;
        nextPackId = generated.pack.id;
        notice = `Random pack loaded with ${generated.packAssets.length} assets.`;
      } else if (packMode === "suggested") {
        const suggested = await suggestBattlePack(selectedThemeId);
        nextKit = suggested.kit;
        notice = `${suggested.explanation.summary} ${suggested.explanation.bullets.join(" ")}`;
      } else if (packMode === "section") {
        nextKit = sectionSubsetKit(manifest, sectionId || sections[0]?.id || "");
        notice = `Section subset loaded with ${nextKit.assets.length} assets.`;
      } else {
        nextKit = themeManifestToKit(manifest);
        notice = `All-assets pack loaded with ${nextKit.assets.length} assets.`;
      }
      setKit(nextKit);
      setBattlePackId(nextPackId);
      setPackNotice(notice);
      setCompositions([]);
      setCompositionRatings({});
      resetEditor();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load pack.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadPack().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedThemeId, packMode, sectionId]);

  function generateTen() {
    if (!kit) return;
    setCompositions(generateQaCompositions(kit, 10));
    setCompositionRatings({});
  }

  function toggleCompositionRating(compositionId: string, tag: PackQaCompositionTag) {
    setCompositionRatings((current) => {
      const existing = current[compositionId] ?? [];
      const next = existing.includes(tag) ? existing.filter((entry) => entry !== tag) : [...existing, tag];
      return { ...current, [compositionId]: next };
    });
  }

  async function sendAssetFeedback(assetId: string, tag: PackQaAssetFeedbackTag) {
    await saveMaterialAssetFeedback(assetId, [tag], "Recorded from Pack QA random composition.");
    setPackNotice(`Marked asset ${tag.replace("_", " ")}.`);
  }

  async function saveReview() {
    if (!selectedThemeId) return;
    setBusy(true);
    try {
      await savePackQaReview({
        themeId: selectedThemeId,
        battlePackId,
        memeticStrength: review.memeticStrength,
        usability: review.usability,
        visualQuality: review.visualQuality,
        culturalRelevance: review.culturalRelevance,
        notes: review.notes,
      });
      setPackNotice("Pack QA review saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save QA review.");
    } finally {
      setBusy(false);
    }
  }

  async function promoteTheme() {
    if (!selectedTheme) return;
    setBusy(true);
    try {
      await saveTheme({
        ...selectedTheme,
        status: "ready_for_battles",
      });
      setPackNotice("Theme promoted to ready_for_battles.");
      await refreshThemes();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not promote theme.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1800px] px-4 py-7 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Internal QA Mode</p>
          <h1 className="text-3xl font-black uppercase tracking-[0.12em] text-bone">Meme Pack QA</h1>
          <p className="mt-2 max-w-4xl text-sm text-muted">Rapidly test whether a theme has memetic chemistry before it enters public battles.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>

      {error ? <p className="mb-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      {packNotice ? <p className="mb-4 rounded-xl border border-monitor/40 bg-monitor/10 p-3 text-xs uppercase tracking-[0.12em] text-monitor">{packNotice}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(620px,1fr)_380px]">
        <div className="space-y-4">
          <Panel label="Select Theme">
            <label className="machine-label mb-2 block" htmlFor="qa-theme">Theme</label>
            <select className="machine-input mb-3 px-3 py-2 text-xs" id="qa-theme" onChange={(event) => setSelectedThemeId(event.target.value)} value={selectedThemeId}>
              {themes.map((theme) => <option key={theme.id} value={theme.id}>{`${theme.title} / ${theme.status}`}</option>)}
            </select>
            <label className="machine-label mb-2 block" htmlFor="qa-mode">Pack Mode</label>
            <select className="machine-input mb-3 px-3 py-2 text-xs" id="qa-mode" onChange={(event) => setPackMode(event.target.value as PackQaMode)} value={packMode}>
              <option value="all">All assets</option>
              <option value="random">Random pack</option>
              <option value="suggested">Suggested pack</option>
              <option value="section">Selected section subset</option>
            </select>
            {packMode === "section" ? (
              <select className="machine-input mb-3 px-3 py-2 text-xs" onChange={(event) => setSectionId(event.target.value)} value={sectionId}>
                {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
              </select>
            ) : null}
            <div className="grid gap-2">
              <ArcadeButton className="px-3 py-2" disabled={busy || !selectedThemeId} onClick={loadPack} type="button">Reload Pack</ArcadeButton>
              <ArcadeLink className="px-3 py-2" href={selectedThemeId ? `/solo-battle?themeId=${encodeURIComponent(selectedThemeId)}` : "/solo-battle"} variant="secondary">Launch Solo Battle</ArcadeLink>
            </div>
          </Panel>

          <Panel label="Pack Summary">
            {summary && chemistry ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-alert/40 bg-alert/5 p-3">
                  <p className="machine-label text-alert">Chemistry</p>
                  <p className="mt-2 text-4xl font-black text-bone">{chemistry.totalScore}</p>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{`${scoreLabel(chemistry.totalScore)} / Recognition ${chemistry.recognitionScore}`}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-[0.1em] text-muted">
                  {[
                    ["Faces", summary.roleMix.faces],
                    ["Symbols", summary.roleMix.symbols],
                    ["Captions", summary.roleMix.captions],
                    ["Frames", summary.roleMix.frames],
                    ["Effects", summary.roleMix.effects],
                    ["Backdrops", summary.roleMix.backgrounds],
                  ].map(([label, value]) => (
                    <p className="rounded border border-blood/35 bg-theater p-2" key={label}>{label}<br /><span className="text-lg text-bone">{value}</span></p>
                  ))}
                </div>
                <div>
                  <p className="machine-label mb-2">Section Counts</p>
                  <div className="space-y-1 text-[10px] uppercase tracking-[0.1em] text-muted">
                    {Object.entries(summary.sectionCounts).map(([section, count]) => (
                      <p className="flex justify-between border-b border-blood/25 py-1" key={section}><span>{section}</span><span className="text-bone">{count}</span></p>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="machine-label mb-2 text-alert">Warnings</p>
                  <ul className="space-y-1 text-[10px] uppercase tracking-[0.1em] text-muted">
                    {chemistry.warnings.length ? chemistry.warnings.slice(0, 6).map((warning) => <li key={warning}>{warning}</li>) : <li className="text-monitor">No major chemistry warnings.</li>}
                  </ul>
                </div>
              </div>
            ) : <p className="text-sm text-muted">Load a pack to inspect it.</p>}
          </Panel>

          <Panel label="Fix Pack">
            <ul className="space-y-2 text-[11px] uppercase tracking-[0.12em] text-muted">
              {fixSuggestions.length ? fixSuggestions.slice(0, 8).map((suggestion) => <li className="rounded border border-blood/35 bg-theater p-2" key={suggestion}>{suggestion}</li>) : <li className="text-monitor">No urgent fix suggestions.</li>}
            </ul>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel label="Quick Canvas Test">
            {kit ? (
              <div className="grid gap-4 2xl:grid-cols-[minmax(520px,1fr)_360px]">
                <PublicCanvasStage kit={kit} ref={editorRef} />
                <PublicAssetDock adminMode kit={kit} />
              </div>
            ) : <p className="text-sm text-muted">Select a theme to load the QA canvas.</p>}
          </Panel>

          <Panel label="Rapid Composition Generator">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Generate ten fast drafts and rate the chemistry.</p>
              <div className="flex flex-wrap gap-2">
                <ArcadeButton className="px-3 py-2" disabled={!kit} onClick={generateTen} type="button">Generate 10 Random Surgeries</ArcadeButton>
                <ArcadeButton className="px-3 py-2" disabled={!kit} onClick={() => kit && randomSurgery(kit)} type="button" variant="secondary">Send One to Canvas</ArcadeButton>
              </div>
            </div>
            {compositions.length ? (
              <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {compositions.map((composition) => (
                  <CompositionPreview
                    composition={composition}
                    key={composition.id}
                    onAssetFeedback={sendAssetFeedback}
                    onToggleRating={(tag) => toggleCompositionRating(composition.id, tag)}
                    ratings={compositionRatings[composition.id] ?? []}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-blood/35 p-8 text-center text-xs uppercase tracking-[0.16em] text-muted">
                No generated surgeries yet.
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel label="Pack Rating">
            <div className="space-y-3">
              <RatingInput label="Memetic Strength" onChange={(value) => setReview((current) => ({ ...current, memeticStrength: value }))} value={review.memeticStrength} />
              <RatingInput label="Usability" onChange={(value) => setReview((current) => ({ ...current, usability: value }))} value={review.usability} />
              <RatingInput label="Visual Quality" onChange={(value) => setReview((current) => ({ ...current, visualQuality: value }))} value={review.visualQuality} />
              <RatingInput label="Cultural Relevance" onChange={(value) => setReview((current) => ({ ...current, culturalRelevance: value }))} value={review.culturalRelevance} />
              <textarea className="machine-input min-h-28 text-xs" onChange={(event) => setReview((current) => ({ ...current, notes: event.target.value }))} placeholder="QA notes: what worked, what failed, what needs upload/redraw..." value={review.notes} />
              <ArcadeButton className="w-full px-3 py-2" disabled={!selectedThemeId || busy} onClick={saveReview} type="button">Save Pack Rating</ArcadeButton>
            </div>
          </Panel>

          <Panel label="Promote Pack">
            <p className="mb-3 text-xs uppercase tracking-[0.12em] text-muted">
              If the pack feels good, mark the theme as ready_for_battles. This does not publish or enable wagering.
            </p>
            <ArcadeButton className="w-full px-3 py-2" disabled={!selectedTheme || busy} onClick={promoteTheme} type="button" variant="secondary">Mark Theme Ready</ArcadeButton>
          </Panel>

          <Panel label="Composition Ratings">
            <div className="space-y-2 text-[10px] uppercase tracking-[0.1em] text-muted">
              {compositions.map((composition, index) => (
                <p className="flex justify-between rounded border border-blood/35 bg-theater p-2" key={composition.id}>
                  <span>Surgery {index + 1}</span>
                  <span className="text-bone">{(compositionRatings[composition.id] ?? []).join(", ") || "unrated"}</span>
                </p>
              ))}
              {!compositions.length ? <p>No composition ratings yet.</p> : null}
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
