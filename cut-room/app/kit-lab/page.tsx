import { KitLabClient } from "@/components/game/kit-lab-client";

type KitLabSearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function KitLabPage({
  searchParams,
}: {
  searchParams: KitLabSearchParams;
}) {
  const params = await searchParams;
  return <KitLabClient initialKitId={single(params.kit)} />;
}
