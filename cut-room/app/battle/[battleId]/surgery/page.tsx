import { redirect } from "next/navigation";

export default async function LegacySurgeryPage({ params }: { params: Promise<{ battleId: string }> }) {
  const { battleId } = await params;
  redirect(`/battle/${battleId}`);
}
