import { type NextRequest, NextResponse } from "next/server";

export type BookSearchResult = {
  key: string;
  title: string;
  author: string | null;
  coverId: number | null;
  year: number | null;
};

type OpenLibraryDoc = {
  key?: unknown;
  title?: unknown;
  author_name?: unknown;
  cover_i?: unknown;
  first_publish_year?: unknown;
};

const SEARCH_URL = "https://openlibrary.org/search.json";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 3 || query.length > 100) {
    return NextResponse.json({ results: [] });
  }

  const url = new URL(SEARCH_URL);
  url.searchParams.set("q", query);
  url.searchParams.set(
    "fields",
    "key,title,author_name,cover_i,first_publish_year",
  );
  url.searchParams.set("limit", "6");

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "bookfolk/0.1" },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 86_400 },
    });
    if (!response.ok) throw new Error(`Open Library ${response.status}`);
    const body = (await response.json()) as { docs?: OpenLibraryDoc[] };
    const results: BookSearchResult[] = (body.docs ?? []).flatMap((doc) => {
      if (typeof doc.key !== "string" || typeof doc.title !== "string") {
        return [];
      }
      const author = Array.isArray(doc.author_name)
        ? doc.author_name.filter((name) => typeof name === "string")[0]
        : undefined;
      return [
        {
          key: doc.key,
          title: doc.title,
          author: author ?? null,
          coverId: typeof doc.cover_i === "number" ? doc.cover_i : null,
          year:
            typeof doc.first_publish_year === "number"
              ? doc.first_publish_year
              : null,
        },
      ];
    });
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "public, max-age=3600" } },
    );
  } catch (error) {
    console.error("[books] search failed", {
      type: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ results: [] }, { status: 502 });
  }
}
