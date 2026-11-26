import { ThreeWsEmbedClient } from "@/components/integrations/threews-embed-client";

type EmbedSearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SurgeryEmbedPage({
  searchParams,
}: {
  searchParams: EmbedSearchParams;
}) {
  const params = await searchParams;
  const sessionToken = single(params.sessionToken);
  if (!sessionToken) {
    return (
      <div className="min-h-screen bg-theater/60 p-4">
        <section className="machine-panel p-5">
          <p className="machine-label mb-3 text-alert">Embed Session Required</p>
          <p className="text-sm text-muted">Create a skill session, then load /surgery/embed?sessionToken=...</p>
        </section>
      </div>
    );
  }

  return <ThreeWsEmbedClient sessionToken={sessionToken} />;
}
