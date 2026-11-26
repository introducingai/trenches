import { TestCanvasClient } from "@/components/game/test-canvas-client";

export default async function TestCanvasPage({
  searchParams,
}: {
  searchParams?: Promise<{ themeId?: string; kit?: string; assetIds?: string }>;
}) {
  const params = await searchParams;
  const initialAssetIds = params?.assetIds?.split(",").map((id) => id.trim()).filter(Boolean) ?? [];
  return <TestCanvasClient initialThemeId={params?.themeId ?? params?.kit} initialAssetIds={initialAssetIds} />;
}
