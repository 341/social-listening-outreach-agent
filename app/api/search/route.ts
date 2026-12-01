import { NextResponse } from "next/server";
import { runSearch } from "@/lib/search";
import type { SourceId } from "@/lib/types";

/**
 * POST /api/search  { query: string, sources?: SourceId[] }
 * Runs a search across the selected sources and persists relevant posts as leads.
 */
export async function POST(request: Request) {
  let body: { query?: string; sources?: SourceId[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const query = body.query?.trim();
  if (!query) {
    return NextResponse.json({ error: "Enter at least one keyword or hashtag." }, { status: 400 });
  }

  try {
    const result = await runSearch(query, body.sources);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Search failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
