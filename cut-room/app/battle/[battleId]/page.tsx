import { PublicBattleShell } from "@/components/public/public-battle-shell";

type Params = Promise<{ battleId: string }>;

export default async function PublicBattlePage({ params }: { params: Params }) {
  return <PublicBattleShell battleId={(await params).battleId} />;
}
