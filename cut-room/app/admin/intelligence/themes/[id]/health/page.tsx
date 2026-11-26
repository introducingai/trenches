import { KitHealthClient } from "@/components/admin/kit-health-client";

type Params = Promise<{ id: string }>;

export default async function KitHealthPage({ params }: { params: Params }) {
  return <KitHealthClient themeId={(await params).id} />;
}
