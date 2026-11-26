import { notFound } from "next/navigation";
import { SoloBattleClient } from "@/components/game/solo-battle-client";

export default async function SoloBattlePage({
  searchParams,
}: {
  searchParams?: Promise<{ themeId?: string }>;
}) {
  if (process.env.NODE_ENV === "production" && process.env.DEV_TOOLS_ENABLED !== "true") {
    notFound();
  }
  const params = await searchParams;
  return <SoloBattleClient initialThemeId={params?.themeId} />;
}
