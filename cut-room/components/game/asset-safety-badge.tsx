import { assetBadge } from "@/lib/game/asset-safety";
import type { KitAsset } from "@/lib/game/types";

export function AssetSafetyBadge({ asset }: { asset: KitAsset }) {
  const badge = assetBadge(asset);
  return (
    <span className={`inline-flex border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] ${badge.className}`}>
      {badge.label}
    </span>
  );
}
