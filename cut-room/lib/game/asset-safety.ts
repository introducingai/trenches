import type { CreateBattleInput, Kit, KitAsset } from "./types";

export type AssetBadge = {
  label: "SAFE" | "REVIEW" | "ARCHIVE" | "BLOCKED";
  className: string;
};

export function assetBadge(asset: KitAsset): AssetBadge {
  if (asset.safetyStatus === "blocked" || asset.licenseStatus === "blocked" || asset.licenseStatus === "do_not_use") {
    return { label: "BLOCKED", className: "border-alert bg-alert/15 text-alert" };
  }
  if (asset.licenseStatus === "archive_only" || asset.safetyStatus === "local_only") {
    return { label: "ARCHIVE", className: "border-gold/60 bg-gold/10 text-gold" };
  }
  if (asset.safetyStatus === "review_required" || asset.licenseStatus === "brand_reference") {
    return { label: "REVIEW", className: "border-bronze/60 bg-bronze/10 text-bronze" };
  }
  return { label: "SAFE", className: "border-monitor/60 bg-monitor/10 text-monitor" };
}

export function isProductionSafeAsset(asset: KitAsset) {
  return asset.safetyStatus === "production_safe" && asset.licenseStatus !== "archive_only";
}

export function kitSafetyWarning(kit: Kit) {
  const reviewCount = kit.assets.filter((asset) => asset.safetyStatus === "review_required").length;
  const archiveCount = kit.assets.filter((asset) => asset.licenseStatus === "archive_only").length;
  if (!reviewCount && !archiveCount) return null;
  return `${reviewCount} review-required / ${archiveCount} archive-only assets in this material bank.`;
}

export function assetIsAllowedInRoom(
  asset: KitAsset,
  room: Pick<CreateBattleInput, "isRanked" | "isWager"> & { testMode?: boolean },
) {
  if (asset.safetyStatus === "blocked" || asset.licenseStatus === "blocked" || asset.licenseStatus === "do_not_use") return false;
  // Private/devnet rooms are explicitly a closed product test. Keep the shared
  // editor catalog intact there; only assets marked as blocked are removed.
  if (room.testMode === true) return true;
  if (!asset.allowInPublicArchive) return false;
  if (room.isRanked && (!asset.allowInRanked || asset.licenseStatus === "archive_only")) return false;
  if (room.isWager && (!asset.allowInWager || asset.licenseStatus === "archive_only")) return false;
  return true;
}

export function validateKitForRoom(
  kit: Kit,
  room: Pick<CreateBattleInput, "isRanked" | "isWager"> & { testMode?: boolean },
) {
  const restricted = restrictedAssetsForRoom(kit, room);
  if (!restricted.length) return null;
  const roomKind = room.isWager ? "wager" : room.isRanked ? "ranked" : "public archive";
  return `${roomKind.toUpperCase()} room blocked: ${restricted.length} asset(s) are not cleared for this use.`;
}

export function restrictedAssetsForRoom(
  kit: Kit,
  room: Pick<CreateBattleInput, "isRanked" | "isWager"> & { testMode?: boolean },
) {
  return kit.assets.filter((asset) => !assetIsAllowedInRoom(asset, room));
}

export function kitForRoom(
  kit: Kit,
  room: Pick<CreateBattleInput, "isRanked" | "isWager"> & { testMode?: boolean },
): Kit {
  return { ...kit, assets: kit.assets.filter((asset) => assetIsAllowedInRoom(asset, room)) };
}
