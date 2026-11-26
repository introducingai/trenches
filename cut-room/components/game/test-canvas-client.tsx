"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PublicAssetDock } from "@/components/game/public/PublicAssetDock";
import { PublicCanvasStage } from "@/components/public/public-canvas-stage";
import { ArcadeButton } from "@/components/ui/arcade-button";
import { ArcadeLink } from "@/components/ui/arcade-button";
import { Panel, StatusLamp } from "@/components/ui/panel";
import type { CanvasEditorHandle } from "@/components/game/editor/canvas-editor-dynamic";
import { useEditorStore } from "@/components/game/editor/editor-store";
import { LOCAL_DEMO_KITS } from "@/lib/game/demo";
import { generateBattlePack } from "@/lib/game/battle-pack-generator";
import { backendLabel, getAvailableKits } from "@/lib/game/service";
import { getMaterialAssets, getThemeManifest, getThemes, normalizeSectionCategory, themeManifestToKit } from "@/lib/game/material-bank";
import { suggestBattlePack } from "@/lib/intelligence/suggest-pack";
import type { Kit, MaterialAsset } from "@/lib/game/types";

type SmokeResult = {
  id: string;
  name: string;
  url: string | null;
  status: "loaded" | "failed" | "missing_url";
};

function checkImage(asset: Kit["assets"][number]) {
  return new Promise<SmokeResult>((resolve) => {
    const url = asset.thumbnailUrl ?? asset.assetUrl;
    if (!url) {
      resolve({ id: asset.id, name: asset.name, url: null, status: "missing_url" });
      return;
    }
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve({ id: asset.id, name: asset.name, url, status: "loaded" });
    image.onerror = () => resolve({ id: asset.id, name: asset.name, url, status: "failed" });
    image.src = url;
  });
}

function kitFromSelectedAssets(assets: MaterialAsset[]): Kit | null {
  if (!assets.length) return null;
  return {
    id: "curator-selected-assets",
    slug: "curator-selected-assets",
    name: "Curator Selected Assets",
    description: "Temporary direct material selection from Asset Curator.",
    visualStyle: "Asset Curator test selection",
    licenseType: "material_bank",
    publicationStatus: "draft",
    prompts: ["Test the selected material assets on the surgery table."],
    mutationRules: ["Make one selected asset carry the joke."],
    assets: assets.map((asset, index) => {
      const category = normalizeSectionCategory(asset.dominantFormat ?? "office-objects");
      return {
        id: asset.id,
        kitId: "curator-selected-assets",
        name: asset.name,
        description: asset.description,
        assetUrl: asset.fileUrl,
        fileUrl: asset.fileUrl,
        storagePath: asset.storagePath,
        thumbnailUrl: asset.thumbnailUrl,
        fileType: asset.fileType,
        width: asset.width,
        height: asset.height,
        hasTransparency: asset.hasTransparency,
        dominantFormat: asset.dominantFormat,
        kind: category === "backgrounds" ? "background" : "sticker",
        category,
        sectionId: null,
        sectionName: "Curator Selection",
        sectionSlug: "curator-selection",
        sortOrder: index,
        licenseStatus: asset.licenseStatus,
        safetyStatus: asset.safetyStatus,
        sourceUrl: asset.sourceUrl,
        attributionText: asset.attributionText,
        notes: asset.notes,
        allowInRanked: asset.allowInRanked,
        allowInWager: asset.allowInWager,
        allowInPublicArchive: true,
        tags: asset.tags,
        memeticRole: asset.memeticRole,
        memeticSubrole: asset.memeticSubrole,
        emotionalEnergy: asset.emotionalEnergy,
        culturalDomains: asset.culturalDomains,
        compositionRole: asset.compositionRole,
        recognitionLevel: asset.recognitionLevel,
        remixabilityScore: asset.remixabilityScore,
        legibilityScore: asset.legibilityScore,
        humorPotentialScore: asset.humorPotentialScore,
        gameplayStatus: asset.gameplayStatus,
        curatorNotes: asset.curatorNotes,
      };
    }),
    sourceType: "theme",
  };
}

export function TestCanvasClient({ initialThemeId, initialAssetIds = [] }: { initialThemeId?: string; initialAssetIds?: string[] }) {
  const editorRef = useRef<CanvasEditorHandle>(null);
  const reset = useEditorStore((state) => state.reset);
  const [kits, setKits] = useState<Kit[]>(LOCAL_DEMO_KITS);
  const [kitId, setKitId] = useState(LOCAL_DEMO_KITS[0].id);
  const [notice, setNotice] = useState<string | null>(null);
  const [packId, setPackId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [smokeBusy, setSmokeBusy] = useState(false);
  const [smokeResults, setSmokeResults] = useState<SmokeResult[]>([]);
  const initialAssetKey = initialAssetIds.join(",");
  const kit = kits.find((candidate) => candidate.id === kitId) ?? kits[0] ?? LOCAL_DEMO_KITS[0];
  const sections = useMemo(
    () => Array.from(new Set(kit.assets.map((asset) => asset.sectionName ?? asset.category))),
    [kit.assets],
  );
  const missingUrls = useMemo(
    () => kit.assets.filter((asset) => !(asset.thumbnailUrl ?? asset.assetUrl)),
    [kit.assets],
  );

  useEffect(() => {
    getThemes()
      .then(async (themes) => {
        const themeKits = (
          await Promise.all(themes.map((theme) => getThemeManifest(theme.id)))
        )
          .filter((manifest): manifest is NonNullable<typeof manifest> => Boolean(manifest))
          .map((manifest) => themeManifestToKit(manifest));
        const selectedKit = initialAssetIds.length
          ? kitFromSelectedAssets((await getMaterialAssets()).filter((asset) => initialAssetIds.includes(asset.id)))
          : null;
        const available = selectedKit ? [selectedKit, ...themeKits] : themeKits.length ? themeKits : await getAvailableKits();
        setKits(available.length ? available : LOCAL_DEMO_KITS);
        setKitId((current) => {
          if (selectedKit) return selectedKit.id;
          if (initialThemeId && available.some((candidate) => candidate.id === initialThemeId || candidate.themeId === initialThemeId)) return initialThemeId;
          return available.some((candidate) => candidate.id === current) ? current : (available[0]?.id ?? LOCAL_DEMO_KITS[0].id);
        });
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load themes."))
      .finally(() => setLoading(false));
  }, [initialThemeId, initialAssetKey, initialAssetIds]);

  useEffect(() => {
    reset();
    setPackId(kit.battlePackId ?? null);
    setSmokeResults([]);
    if (process.env.NODE_ENV !== "production") {
      kit.assets.forEach((asset) => {
        if (!(asset.thumbnailUrl ?? asset.assetUrl)) console.warn("[Meme Surgery] missing asset URL", asset);
      });
    }
  }, [kit.id, kit.assets, kit.battlePackId, reset]);

  async function useAllAssets() {
    const manifest = await getThemeManifest(kit.themeId ?? kit.id).catch(() => null);
    if (!manifest) {
      setNotice("Using current demo kit assets.");
      setPackId(null);
      reset();
      return;
    }
    const fullKit = themeManifestToKit(manifest);
    setKits((current) => current.map((candidate) => candidate.id === kit.id ? fullKit : candidate));
    setKitId(fullKit.id);
    setNotice(`Loaded all ${fullKit.assets.length} theme assets.`);
    setPackId(null);
    reset();
  }

  async function randomPack() {
    setError(null);
    try {
      const generated = await generateBattlePack({
        battleId: null,
        themeId: kit.themeId ?? kit.id,
        mode: "random_seeded",
        entryMode: "casual",
      });
      setKits((current) => current.map((candidate) => candidate.id === kit.id ? generated.kit : candidate));
      setKitId(generated.kit.id);
      setPackId(generated.pack.id);
      setNotice(`Generated random pack ${generated.pack.id.slice(0, 8)} with ${generated.packAssets.length} assets.`);
      reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not generate random pack.");
    }
  }

  async function suggestedPack() {
    setError(null);
    try {
      const suggested = await suggestBattlePack(kit.themeId ?? kit.id);
      setKits((current) => current.map((candidate) => candidate.id === kit.id ? suggested.kit : candidate));
      setKitId(suggested.kit.id);
      setPackId("suggested-pack");
      setNotice(`${suggested.explanation.summary} ${suggested.explanation.bullets.join(" ")}`);
      reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not suggest pack.");
    }
  }

  async function runSmoke() {
    setSmokeBusy(true);
    setSmokeResults([]);
    const results = await Promise.all(kit.assets.map(checkImage));
    setSmokeResults(results);
    setSmokeBusy(false);
  }

  return (
    <main className="mx-auto max-w-[1700px] px-4 py-7 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-blood/35 pb-5">
        <div>
          <p className="machine-label mb-2 text-alert">Dev Canvas Test</p>
          <h1 className="text-3xl font-bold uppercase tracking-[0.12em] text-bone">Direct Surgery Table</h1>
          <p className="mt-2 text-sm text-muted">No lobby, no auth requirement, no voting. Just theme assets meeting canvas tools.</p>
        </div>
        <StatusLamp active label={backendLabel()} />
      </header>
      {error ? <p className="mb-4 rounded-xl border border-alert/50 bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-xl border border-monitor/40 bg-monitor/10 p-3 text-xs uppercase tracking-[0.12em] text-monitor">{notice}</p> : null}
      <div className="mb-5 grid gap-4 xl:grid-cols-[330px_1fr]">
        <Panel label="Theme / Pack">
          <label className="machine-label mb-2 block" htmlFor="test-canvas-theme">Theme</label>
          <select
            className="machine-input px-2 py-2 text-xs"
            disabled={loading}
            id="test-canvas-theme"
            onChange={(event) => setKitId(event.target.value)}
            value={kit.id}
          >
            {kits.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
          </select>
          <div className="mt-4 grid gap-2">
            <ArcadeButton className="px-3 py-2" onClick={useAllAssets} type="button" variant="quiet">Use All Assets</ArcadeButton>
            <ArcadeButton className="px-3 py-2" onClick={randomPack} type="button" variant="secondary">Generate Random Pack</ArcadeButton>
            <ArcadeButton className="px-3 py-2" onClick={suggestedPack} type="button">Suggest Pack</ArcadeButton>
            <ArcadeButton className="px-3 py-2" disabled={smokeBusy || !kit.assets.length} onClick={runSmoke} type="button" variant="secondary">
              {smokeBusy ? "Testing..." : "Run Asset Smoke Test"}
            </ArcadeButton>
            <ArcadeLink className="px-3 py-2" href={`/solo-battle?themeId=${encodeURIComponent(kit.themeId ?? kit.id)}`} variant="secondary">
              Launch Solo Battle
            </ArcadeLink>
          </div>
        </Panel>
        <Panel label="Debug Panel">
          <div className="grid gap-2 text-[10px] uppercase tracking-[0.12em] text-muted md:grid-cols-3">
            <p className="border border-blood/35 bg-theater p-3">Theme ID<br /><span className="text-bone">{kit.themeId ?? kit.id}</span></p>
            <p className="border border-blood/35 bg-theater p-3">Battle Pack<br /><span className="text-bone">{packId ?? "none"}</span></p>
            <p className="border border-blood/35 bg-theater p-3">Assets<br /><span className="text-bone">{kit.assets.length}</span></p>
            <p className="border border-blood/35 bg-theater p-3">Sections<br /><span className="text-bone">{sections.length}</span></p>
            <p className="border border-blood/35 bg-theater p-3">Source<br /><span className="text-bone">{kit.sourceType ?? "demo fallback"}</span></p>
            <p className="border border-blood/35 bg-theater p-3">Missing URLs<br /><span className="text-bone">{missingUrls.length}</span></p>
          </div>
          {smokeResults.length ? (
            <div className="mt-4 grid gap-2 md:grid-cols-3">
              {(["loaded", "failed", "missing_url"] as const).map((status) => (
                <p className="border border-blood/35 bg-theater p-3 text-[10px] uppercase tracking-[0.12em] text-muted" key={status}>
                  {status.replace("_", " ")}<br />
                  <span className="text-2xl text-bone">{smokeResults.filter((result) => result.status === status).length}</span>
                </p>
              ))}
            </div>
          ) : null}
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(640px,1fr)_380px]">
        <PublicCanvasStage kit={kit} ref={editorRef} />
        <PublicAssetDock adminMode kit={kit} />
      </div>
    </main>
  );
}
