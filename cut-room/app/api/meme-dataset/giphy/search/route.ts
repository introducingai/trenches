import { NextResponse } from "next/server";

type GiphyImage = {
  url?: string;
  webp?: string;
  width?: string;
  height?: string;
};

type GiphyResult = {
  id: string;
  title?: string;
  url?: string;
  images?: {
    fixed_width?: GiphyImage;
    downsized_medium?: GiphyImage;
    original?: GiphyImage;
  };
};

export async function GET(request: Request) {
  const apiKey = process.env.GIPHY_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "GIPHY_API_KEY is not configured." }, { status: 503 });
  }
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim();
  if (!query) return NextResponse.json({ results: [] });

  const params = new URLSearchParams({
    api_key: apiKey,
    q: query,
    limit: String(Math.min(24, Math.max(1, Number(url.searchParams.get("limit") ?? 12)))),
    rating: "pg-13",
    lang: "en",
    bundle: "messaging_non_clips",
  });
  const response = await fetch(`https://api.giphy.com/v1/gifs/search?${params.toString()}`, {
    next: { revalidate: 0 },
  });
  if (!response.ok) {
    return NextResponse.json({ error: "GIPHY search failed." }, { status: response.status });
  }
  const payload = await response.json() as { data?: GiphyResult[] };
  const results = (payload.data ?? []).map((entry) => {
    const preview = entry.images?.fixed_width ?? entry.images?.downsized_medium ?? entry.images?.original ?? {};
    return {
      id: entry.id,
      title: entry.title || "Untitled GIF",
      giphyUrl: entry.url,
      previewImageUrl: preview.webp ?? preview.url,
      width: preview.width ? Number(preview.width) : null,
      height: preview.height ? Number(preview.height) : null,
    };
  }).filter((entry) => entry.giphyUrl && entry.previewImageUrl);

  return NextResponse.json({
    attribution: "Powered by GIPHY",
    results,
  });
}
