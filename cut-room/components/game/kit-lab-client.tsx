"use client";

import { useEffect, useMemo, useState } from "react";
import { AssetSafetyBadge } from "@/components/game/asset-safety-badge";
import { CanvasEditor } from "@/components/game/editor/canvas-editor-dynamic";
import { useEditorStore } from "@/components/game/editor/editor-store";
import { LayerControls } from "@/components/game/editor/layer-controls";
import { PublicAssetDock } from "@/components/game/public/PublicAssetDock";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import { LOCAL_DEMO_KITS } from "@/lib/game/demo";
import { generateBattlePack } from "@/lib/game/battle-pack-generator";
import { getAssetUsageStats } from "@/lib/game/intelligence";
import { suggestBattlePack, type SuggestedBattlePack } from "@/lib/intelligence/suggest-pack";
import { getThemeManifest, getThemes, themeManifestToKit } from "@/lib/game/material-bank";
import { backendLabel, getAvailableKits } from "@/lib/game/service";
import { computeRoleDistribution, roleBadgeLabel, roleMixWarnings } from "@/lib/game/asset-taxonomy";
import { scoreAssetListChemistry } from "@/lib/intelligence/meme-chemistry";
import type { AssetCategory, Kit, KitAsset } from "@/lib/game/types";

const FEEDBACK_STORAGE_KEY = "meme-surgery-kit-lab-feedback-v1";

const categoryLabels: Record<AssetCategory, string> = {
  backgrounds: "Backdrops",
  "ui-elements": "Interface Organs",
  "crypto-objects": "Chain Symbols",
  "face-organs": "Meme Faces",
  "office-objects": "Market Objects",
  effects: "Contaminants",
  "text-snippets": "Caption Grafts",
  memes: "Memes",
};

const signalLabels = {
  useful: "Useful",
  boring: "Boring",
  tooClean: "Too Clean",
  tooMessy: "Too Messy",
  needsRedraw: "Needs Redraw",
} as const;

type Signal = keyof typeof signalLabels;

type AssetFeedback = {
  signals: Record<Signal, boolean>;
  productionSafe: boolean | null;
  notes: string;
  updatedAt: string;
};

const emptySignals: Record<Signal, boolean> = {
  useful: false,
  boring: false,
  tooClean: false,
  tooMessy: false,
  needsRedraw: false,
};

function emptyFeedback(): AssetFeedback {
  return {
    signals: { ...emptySignals },
    productionSafe: null,
    notes: "",
    updatedAt: "",
  };
}

function readable(value: string) {
  return value.replaceAll("_", " ");
}

function Permission({ enabled, label }: { enabled: boolean; label: string }) {
  return (
    <span className={`border px-2 py-1 text-[9px] uppercase tracking-[0.12em] ${
      enabled ? "border-monitor/50 text-monitor" : "border-alert/45 text-alert"
    }`}>
      {label} {"//"} {enabled ? "yes" : "no"}
    </span>
  );
}

function MetadataInspector({ asset }: { asset: KitAsset | undefined }) {
  if (!asset) {
    return (
      <Panel label="Material Scan">
        <p className="border border-dashed border-blood/40 p-4 text-xs uppercase tracking-[0.14em] text-muted">
          Select an organ for metadata inspection.
        </p>
      </Panel>
    );
  }

  return (
    <Panel label="Material Scan">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex size-20 shrink-0 items-center justify-center border border-blood/45 bg-theater p-2">
          <img alt={asset.name} className="max-h-full max-w-full object-contain" src={asset.assetUrl} />
        </div>
        <div className="min-w-0">
          <p className="mb-2 truncate text-sm font-bold uppercase tracking-[0.12em] text-bone">{asset.name}</p>
          <AssetSafetyBadge asset={asset} />
          <p className="mt-2 flex flex-wrap gap-1 text-[10px] uppercase tracking-[0.13em]">
            <span className="text-muted">{categoryLabels[asset.category]}</span>
            <span className="border border-alert/40 bg-alert/10 px-1 text-alert">{roleBadgeLabel(asset.memeticRole)}</span>
          </p>
        </div>
      </div>
      <dl className="space-y-2 border-t border-blood/30 pt-3 text-[10px] uppercase tracking-[0.11em]">
        <div className="flex justify-between gap-2"><dt className="text-muted">License</dt><dd className="text-bone">{readable(asset.licenseStatus)}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted">Safety</dt><dd className="text-bone">{readable(asset.safetyStatus)}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted">Kind</dt><dd className="text-bone">{asset.kind}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted">Role</dt><dd className="text-bone">{readable(asset.memeticRole ?? "other")}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted">Composition</dt><dd className="text-bone">{readable(asset.compositionRole ?? "decoration")}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted">Gameplay</dt><dd className="text-bone">{readable(asset.gameplayStatus ?? "untested")}</dd></div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-1">
        <Permission enabled={asset.allowInRanked} label="Ranked" />
        <Permission enabled={asset.allowInWager} label="Wager" />
        <Permission enabled={asset.allowInPublicArchive} label="Archive" />
      </div>
      {asset.tags.length ? (
        <div className="mt-4 flex flex-wrap gap-1">
          {asset.tags.map((tag) => (
            <span className="bg-blood/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-muted" key={tag}>
              #{tag}
            </span>
          ))}
        </div>
      ) : null}
      {asset.attributionText ? <p className="mt-4 text-[10px] leading-relaxed text-muted">{asset.attributionText}</p> : null}
      {asset.notes ? <p className="mt-2 text-[10px] leading-relaxed text-muted">Note // {asset.notes}</p> : null}
    </Panel>
  );
}

function FeedbackStation({
  asset,
  feedback,
  reviewedCount,
  onUpdate,
}: {
  asset: KitAsset | undefined;
  feedback: AssetFeedback;
  reviewedCount: number;
  onUpdate: (patch: Partial<AssetFeedback>) => void;
}) {
  if (!asset) return null;

  return (
    <Panel label="Feedback Station">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.13em] text-bone">{asset.name}</p>
        <span className="text-[9px] uppercase tracking-[0.13em] text-monitor">{reviewedCount} reviewed</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(signalLabels) as Signal[]).map((signal) => (
          <button
            aria-pressed={feedback.signals[signal]}
            className={`border p-2 text-[10px] uppercase tracking-[0.12em] transition ${
              feedback.signals[signal]
                ? "border-alert bg-alert/15 text-bone"
                : "border-blood/40 bg-theater text-muted hover:border-alert"
            }`}
            key={signal}
            onClick={() => onUpdate({ signals: { ...feedback.signals, [signal]: !feedback.signals[signal] } })}
            type="button"
          >
            {signalLabels[signal]}
          </button>
        ))}
      </div>
      <p className="machine-label mb-2 mt-5">Production Safe?</p>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Unknown", value: null },
          { label: "Yes", value: true },
          { label: "No", value: false },
        ].map((choice) => (
          <button
            aria-pressed={feedback.productionSafe === choice.value}
            className={`border px-2 py-2 text-[10px] uppercase tracking-[0.12em] transition ${
              feedback.productionSafe === choice.value
                ? "border-monitor bg-monitor/10 text-monitor"
                : "border-blood/40 text-muted hover:border-alert"
            }`}
            key={choice.label}
            onClick={() => onUpdate({ productionSafe: choice.value })}
            type="button"
          >
            {choice.label}
          </button>
        ))}
      </div>
      <label className="machine-label mb-2 mt-5 block" htmlFor="asset-feedback-notes">Notes</label>
      <textarea
        className="machine-input min-h-24 resize-y text-xs"
        id="asset-feedback-notes"
        onChange={(event) => onUpdate({ notes: event.target.value })}
        placeholder="Fun? Confusing? Needs a sharper silhouette?"
        value={feedback.notes}
      />
      <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-muted">
        Saved locally in this browser {feedback.updatedAt ? "// feedback recorded" : "// awaiting diagnosis"}
      </p>
    </Panel>
  );
}

export function KitLabClient({ initialKitId }: { initialKitId?: string }) {
  const [kits, setKits] = useState<Kit[]>(LOCAL_DEMO_KITS);
  const [kitId, setKitId] = useState(initialKitId ?? LOCAL_DEMO_KITS[0].id);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [packNotice, setPackNotice] = useState<string | null>(null);
  const [packExplanation, setPackExplanation] = useState<SuggestedBattlePack["explanation"] | null>(null);
  const [packSeed, setPackSeed] = useState("");
  const [loading, setLoading] = useState(true);
  const [inspectedAssetId, setInspectedAssetId] = useState<string | null>(null);
  const [feedbackByAsset, setFeedbackByAsset] = useState<Record<string, AssetFeedback>>({});
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});
  const [feedbackReady, setFeedbackReady] = useState(false);
  const nodes = useEditorStore((state) => state.nodes);
  const selectedId = useEditorStore((state) => state.selectedId);
  const reset = useEditorStore((state) => state.reset);
  const kit = kits.find((candidate) => candidate.id === kitId) ?? kits[0] ?? LOCAL_DEMO_KITS[0];
  const selectedNode = nodes.find((node) => node.id === selectedId);
  const inspectedAsset = kit.assets.find((asset) => asset.id === inspectedAssetId) ?? kit.assets[0];
  const feedback = inspectedAsset ? feedbackByAsset[inspectedAsset.id] ?? emptyFeedback() : emptyFeedback();
  const reviewedCount = kit.assets.filter((asset) => feedbackByAsset[asset.id]?.updatedAt).length;

  useEffect(() => {
    getThemes()
      .then(async (themes) => {
        const themeKits = (
          await Promise.all(themes.map((theme) => getThemeManifest(theme.id)))
        )
          .filter((manifest): manifest is NonNullable<typeof manifest> => Boolean(manifest))
          .map((manifest) => themeManifestToKit(manifest));
        if (themeKits.length) {
          setKits(themeKits);
          setKitId((current) =>
            themeKits.some((candidate) => candidate.id === current)
              ? current
              : initialKitId && themeKits.some((candidate) => candidate.id === initialKitId)
                ? initialKitId
                : themeKits[0].id,
          );
          return;
        }
        const available = await getAvailableKits();
        if (available.length) setKits(available);
      })
      .catch((cause) => setLoadError(cause instanceof Error ? cause.message : "Kit material bank unavailable."))
      .finally(() => setLoading(false));
  }, [initialKitId]);

  useEffect(() => {
    getAssetUsageStats()
      .then((stats) => setUsageCounts(Object.fromEntries(stats.map((entry) => [entry.materialAssetId, entry.timesUsed]))))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (raw) {
      try {
        setFeedbackByAsset(JSON.parse(raw) as Record<string, AssetFeedback>);
      } catch {
        window.localStorage.removeItem(FEEDBACK_STORAGE_KEY);
      }
    }
    setFeedbackReady(true);
  }, []);

  useEffect(() => {
    if (!feedbackReady) return;
    window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedbackByAsset));
  }, [feedbackByAsset, feedbackReady]);

  useEffect(() => {
    reset();
    setInspectedAssetId(kit.assets[0]?.id ?? null);
  }, [kit.id, kit.assets, reset]);

  useEffect(() => {
    if (selectedNode?.type !== "asset") return;
    const selectedAsset = kit.assets.find((asset) => asset.assetUrl === selectedNode.assetUrl);
    if (selectedAsset) setInspectedAssetId(selectedAsset.id);
  }, [kit.assets, selectedNode]);

  function updateFeedback(patch: Partial<AssetFeedback>) {
    if (!inspectedAsset) return;
    setFeedbackByAsset((stored) => ({
      ...stored,
      [inspectedAsset.id]: {
        ...(stored[inspectedAsset.id] ?? emptyFeedback()),
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  }

  async function generatePackPreview(mode: "random_seeded" | "all") {
    setLoadError(null);
    try {
      const seed = packSeed.trim() || undefined;
      const preview = await generateBattlePack({
        battleId: null,
        themeId: kit.themeId ?? kit.id,
        mode,
        entryMode: "casual",
        seed,
      });
      setKits((current) => current.map((candidate) => candidate.id === kit.id ? preview.kit : candidate));
      setKitId(preview.kit.id);
      setPackNotice(`Battle Pack ${preview.pack.id.slice(0, 8)} loaded // ${preview.packAssets.length} frozen assets // seed ${preview.pack.seed ?? "none"}`);
      setPackExplanation(null);
      reset();
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Could not generate battle pack preview.");
    }
  }

  async function generateSuggestedPack() {
    setLoadError(null);
    try {
      const suggestion = await suggestBattlePack(kit.themeId ?? kit.id);
      setKits((current) => current.map((candidate) => candidate.id === kit.id ? suggestion.kit : candidate));
      setKitId(suggestion.kit.id);
      setPackNotice(`Suggested Pack loaded // ${suggestion.packAssets.length} organs // heuristic v0`);
      setPackExplanation(suggestion.explanation);
      reset();
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Could not suggest a battle pack.");
    }
  }

  const materialCounts = useMemo(
    () => kit.assets.reduce<Record<string, number>>((counts, asset) => ({
      ...counts,
      [asset.sectionName ?? categoryLabels[asset.category]]: (counts[asset.sectionName ?? categoryLabels[asset.category]] ?? 0) + 1,
    }), {}),
    [kit.assets],
  );
  const packWarnings = useMemo(
    () => kit.assets.filter((asset) =>
      asset.safetyStatus === "review_required" ||
      asset.safetyStatus === "local_only" ||
      asset.licenseStatus === "archive_only",
    ),
    [kit.assets],
  );
  const roleMix = useMemo(() => computeRoleDistribution(kit.assets), [kit.assets]);
  const roleWarnings = useMemo(() => roleMixWarnings(kit.assets), [kit.assets]);
  const chemistry = useMemo(() => scoreAssetListChemistry(kit.assets), [kit.assets]);
  const groupedAssets = useMemo(() => {
    const groups = new Map<string, KitAsset[]>();
    kit.assets.forEach((asset) => {
      const label = asset.sectionName ?? categoryLabels[asset.category];
      groups.set(label, [...(groups.get(label) ?? []), asset]);
    });
    return Array.from(groups.entries());
  }, [kit.assets]);

  return (
    <div className="mx-auto max-w-[1680px] px-4 py-7 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Dev / Admin Operating Room</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.11em] text-bone">Kit Lab</h1>
          <p className="mt-3 text-sm text-muted">Test whether meme organs survive contact with the Surgery Table.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>

      <div className="mb-5 grid gap-4 lg:grid-cols-[320px_1fr_1fr]">
        <Panel label="Kit Intake">
          <label className="machine-label mb-2 block" htmlFor="kit-lab-selector">Select Kit</label>
          <select
            className="machine-input px-2 py-2 text-xs"
            id="kit-lab-selector"
            onChange={(event) => setKitId(event.target.value)}
            value={kit.id}
          >
            {kits.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>{candidate.name}</option>
            ))}
          </select>
          <p className="mt-3 text-[10px] uppercase tracking-[0.13em] text-muted">
            {loading ? "Loading material banks..." : `${kit.assets.length} organs catalogued`}
          </p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.13em] text-muted">
            Status // {kit.publicationStatus ?? "local/demo"}
          </p>
          {loadError ? <p className="mt-3 border border-alert/40 bg-alert/10 p-2 text-[10px] uppercase text-alert">Local fallback // {loadError}</p> : null}
          {packNotice ? <p className="mt-3 border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase text-monitor">{packNotice}</p> : null}
          <label className="machine-label mb-2 mt-4 block" htmlFor="kit-lab-seed">Optional Seed</label>
          <input
            className="machine-input px-2 py-2 text-xs"
            id="kit-lab-seed"
            onChange={(event) => setPackSeed(event.target.value)}
            placeholder="chemistry-001"
            value={packSeed}
          />
          <ArcadeButton className="mt-3 w-full px-3 py-2" onClick={() => generatePackPreview("random_seeded")} type="button" variant="secondary">
            Generate Random Pack
          </ArcadeButton>
          <ArcadeButton className="mt-2 w-full px-3 py-2" onClick={() => generatePackPreview("all")} type="button" variant="quiet">
            Use All Assets
          </ArcadeButton>
          <ArcadeButton className="mt-2 w-full px-3 py-2" onClick={generateSuggestedPack} type="button" variant="secondary">
            Suggest Pack
          </ArcadeButton>
          {packExplanation ? (
            <div className="mt-3 border border-monitor/35 bg-monitor/10 p-3">
              <p className="machine-label mb-2 text-monitor">Why this pack?</p>
              <p className="mb-2 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-bone">{packExplanation.summary}</p>
              <div className="space-y-1">
                {packExplanation.bullets.map((bullet) => (
                  <p className="text-[10px] uppercase leading-relaxed tracking-[0.11em] text-muted" key={bullet}>
                    {bullet}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </Panel>
        <Panel label="Kit Dossier">
          <h2 className="text-base font-bold uppercase tracking-[0.14em] text-bone">{kit.name}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{kit.description}</p>
          <p className="mt-3 text-[10px] uppercase tracking-[0.13em] text-muted">Cultural Context // {kit.visualStyle ?? "Unclassified"}</p>
          {packWarnings.length ? (
            <p className="mt-3 border border-gold/45 bg-gold/10 p-2 text-[10px] uppercase tracking-[0.12em] text-gold">
              Patient warning // {packWarnings.length} review, local-only, or archive material{packWarnings.length === 1 ? "" : "s"} in this pack
            </p>
          ) : (
            <p className="mt-3 border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase tracking-[0.12em] text-monitor">
              Patient status // no review/archive warnings
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(materialCounts).map(([category, count]) => (
              <span className="border border-blood/35 bg-theater px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-muted" key={category}>
                {category} {"//"} {count}
              </span>
            ))}
          </div>
        </Panel>
        <Panel label="Role Mix">
          <div className="grid grid-cols-4 gap-2">
            {[
              ["subjects", roleMix.subjects],
              ["symbols", roleMix.symbols],
              ["captions", roleMix.captions],
              ["frames", roleMix.frames],
              ["props", roleMix.props],
              ["effects", roleMix.effects],
              ["backs", roleMix.backgrounds],
              ["generic", roleMix.genericObjects],
            ].map(([label, count]) => (
              <div className="border border-blood/35 bg-theater p-2 text-center" key={label}>
                <p className="text-lg font-bold text-bone">{count}</p>
                <p className="text-[8px] uppercase tracking-[0.12em] text-muted">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[9px] uppercase tracking-[0.12em] text-muted">
            <span className="border border-blood/35 p-2">Remix // {roleMix.averageRemixability?.toFixed(1) ?? "n/a"}</span>
            <span className="border border-blood/35 p-2">Recognition // {roleMix.averageRecognition?.toFixed(1) ?? "n/a"}</span>
          </div>
          {roleWarnings.length ? (
            <div className="mt-3 space-y-2">
              {roleWarnings.slice(0, 3).map((warning) => (
                <p className="border border-gold/45 bg-gold/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-gold" key={warning}>
                  {warning}
                </p>
              ))}
            </div>
          ) : (
            <p className="mt-3 border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase tracking-[0.12em] text-monitor">
              Role mix is battle-testable.
            </p>
          )}
        </Panel>
        <Panel label="Chemistry Score">
          <div className="flex items-end justify-between gap-3">
            <p className={chemistry.totalScore >= 65 ? "text-5xl font-black text-monitor" : "text-5xl font-black text-gold"}>{chemistry.totalScore}</p>
            <p className="pb-2 text-[10px] uppercase tracking-[0.13em] text-muted">Meme Chemistry v0</p>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-[9px] uppercase tracking-[0.12em] text-muted">
            <span className="border border-blood/35 p-2">Role {chemistry.roleMixScore}</span>
            <span className="border border-blood/35 p-2">Funny {chemistry.humorPotentialScore}</span>
            <span className="border border-blood/35 p-2">Safe {chemistry.safetyScore}</span>
          </div>
          <div className="mt-3 space-y-2">
            {chemistry.roleMixScore >= 70 ? (
              <p className="border border-monitor/40 bg-monitor/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-monitor">
                Good: strong role mix for fast compositions.
              </p>
            ) : null}
            {chemistry.warnings.slice(0, 2).map((warning) => (
              <p className="border border-gold/45 bg-gold/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-gold" key={warning}>{warning}</p>
            ))}
            {chemistry.safetyScore < 80 ? (
              <p className="border border-alert/40 bg-alert/10 p-2 text-[10px] uppercase leading-relaxed tracking-[0.11em] text-alert">
                Risk: review or brand-reference materials need curation before public play.
              </p>
            ) : null}
          </div>
        </Panel>
        <Panel label="Test Protocol">
          <p className="mb-3 text-[10px] uppercase tracking-[0.16em] text-alert">Prompt Bank</p>
          <div className="max-h-32 space-y-2 overflow-y-auto pr-1 text-xs text-muted">
            {kit.prompts.map((prompt) => <p className="border-l border-blood/50 pl-3" key={prompt}>{prompt}</p>)}
          </div>
          <p className="mb-2 mt-4 text-[10px] uppercase tracking-[0.16em] text-alert">Mutation Rules</p>
          <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
            {kit.mutationRules.map((rule) => (
              <span className="border border-alert/30 px-2 py-1 text-[9px] uppercase tracking-[0.09em] text-alert" key={rule}>{rule}</span>
            ))}
          </div>
        </Panel>
      </div>
      <Panel className="mb-5" label="Battle Pack Preview">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {groupedAssets.map(([section, assets]) => (
            <div className="border border-blood/35 bg-theater/70 p-3" key={section}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-bone">{section}</p>
                <span className="text-[10px] text-muted">{assets.length}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {assets.slice(0, 10).map((asset) => (
                  <span
                    className={`border px-2 py-1 text-[9px] uppercase tracking-[0.1em] ${
                      asset.safetyStatus === "review_required" || asset.safetyStatus === "local_only" || asset.licenseStatus === "archive_only"
                        ? "border-gold/45 text-gold"
                        : "border-blood/35 text-muted"
                    }`}
                    key={asset.id}
                  >
                    {asset.name}
                  </span>
                ))}
                {assets.length > 10 ? <span className="px-2 py-1 text-[9px] uppercase tracking-[0.1em] text-muted">+{assets.length - 10} more</span> : null}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 2xl:grid-cols-[minmax(600px,1fr)_370px_355px]">
        <div className="space-y-4">
          <CanvasEditor
            downloadName={`${kit.slug}-lab-preview.png`}
            exportLabel="Export PNG"
            kit={kit}
            resetLabel="Reset Canvas"
          />
          <LayerControls />
        </div>
        <PublicAssetDock
          adminMode
          kit={kit}
          onInspectAsset={(asset) => setInspectedAssetId(asset.id)}
          usageCounts={usageCounts}
        />
        <div className="space-y-4">
          <MetadataInspector asset={inspectedAsset} />
          <FeedbackStation
            asset={inspectedAsset}
            feedback={feedback}
            onUpdate={updateFeedback}
            reviewedCount={reviewedCount}
          />
          <Panel label="Lab Procedure">
            <p className="text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
              Click or drag materials to audition them. Select placed layers to operate. Record a diagnosis before shipping a kit into a battle.
            </p>
            <ArcadeButton className="mt-4 w-full px-3 py-2" onClick={reset} type="button" variant="quiet">
              Sterilize Table
            </ArcadeButton>
          </Panel>
        </div>
      </div>
    </div>
  );
}
