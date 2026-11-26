import { MemeDatasetDetailClient } from "@/components/admin/meme-dataset-detail-client";

type MemeDatasetDetailParams = Promise<{ id: string }>;

export default async function MemeDatasetDetailPage({
  params,
}: {
  params: MemeDatasetDetailParams;
}) {
  const { id } = await params;
  return <MemeDatasetDetailClient itemId={id} />;
}
