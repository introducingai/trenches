import { submissionImage } from "@/lib/server/shared-game";

type Params = Promise<{ submissionId: string }>;

export async function GET(request: Request, { params }: { params: Params }) {
  const url = new URL(request.url);
  const object = await submissionImage((await params).submissionId, url.searchParams.get("battleId"), url.searchParams.get("roundId"));
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(object.body, { headers });
}
