import { redirect } from "next/navigation";

export default async function LegacyLobbyPage({ params }: { params: Promise<{ battleId: string }> }) {
  const { battleId } = await params;
  redirect(`/battle/${battleId}`);
}
