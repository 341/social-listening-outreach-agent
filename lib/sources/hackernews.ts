import type { RawPost } from "../types";
import { fetchJson, stripHtml } from "./http";

/**
 * Hacker News adapter, via the official Algolia search API.
 * Docs: https://hn.algolia.com/api — public, no key, generous rate limits.
 *
 * We search both stories and comments: life events ("we just had our first
 * kid…") are mentioned far more often in comments than in story titles.
 */

interface AlgoliaHit {
  objectID: string;
  author: string;
  created_at: string;
  title?: string | null;
  story_text?: string | null;
  comment_text?: string | null;
  story_title?: string | null;
}

interface AlgoliaResponse {
  hits: AlgoliaHit[];
}

/** Pure parsing step, unit-tested against a captured API response. */
export function parseHackerNews(response: AlgoliaResponse): RawPost[] {
  return response.hits
    .map((hit) => {
      const text = hit.comment_text
        ? stripHtml(hit.comment_text)
        : [hit.title, hit.story_text ? stripHtml(hit.story_text) : null]
            .filter(Boolean)
            .join(" — ");
      return {
        source: "hackernews" as const,
        sourcePostId: hit.objectID,
        author: hit.author,
        authorUrl: `https://news.ycombinator.com/user?id=${encodeURIComponent(hit.author)}`,
        text,
        url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
        postedAt: hit.created_at,
      };
    })
    .filter((post) => post.text.length > 0 && post.author);
}

export async function searchHackerNews(keyword: string, limit: number): Promise<RawPost[]> {
  const url =
    "https://hn.algolia.com/api/v1/search?" +
    new URLSearchParams({
      query: `"${keyword}"`,
      tags: "(story,comment)",
      hitsPerPage: String(limit),
    });
  return parseHackerNews(await fetchJson<AlgoliaResponse>(url));
}
