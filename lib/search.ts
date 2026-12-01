import { createSearch, upsertLeads, type ScoredPost } from "./db";
import { DEFAULT_THRESHOLD, scoreRelevance } from "./relevance";
import { SOURCE_ADAPTERS } from "./sources";
import type { Lead, RawPost, Search, SourceId, SourceStatus } from "./types";

/** Results fetched per keyword per source — keeps us polite to the APIs. */
const RESULTS_PER_KEYWORD = 20;
/** Max keywords per search, to bound fan-out. */
const MAX_KEYWORDS = 5;
/** Max leads persisted per search run. */
const MAX_LEADS = 50;

/**
 * "new baby, first home" -> ["new baby", "first home"]
 * "#newbaby #firsthome"  -> ["newbaby", "firsthome"]
 */
export function parseKeywords(query: string): string[] {
  const segments = query
    .split(/[,\n]/)
    .flatMap((segment) => {
      const tags = segment.match(/#[\p{L}\p{N}_]+/gu);
      if (tags && tags.length > 0) return tags.map((tag) => tag.slice(1));
      return [segment];
    })
    .map((keyword) => keyword.trim().toLowerCase())
    .filter((keyword) => keyword.length > 1);
  return [...new Set(segments)].slice(0, MAX_KEYWORDS);
}

export interface SearchRunResult {
  search: Search;
  leads: Lead[];
  sourceStatuses: SourceStatus[];
  /** Posts fetched but dropped by the relevance filter. */
  filteredOut: number;
}

/**
 * Run one search: fan out to the selected source adapters, score every post
 * for life-event relevance, drop noise, persist the rest as review leads.
 *
 * Each source is isolated: a failing or rate-limited API shows up as a
 * per-source error in the UI and never breaks the whole search.
 */
export async function runSearch(query: string, sourceIds?: SourceId[]): Promise<SearchRunResult> {
  const keywords = parseKeywords(query);
  if (keywords.length === 0) {
    throw new Error("Enter at least one keyword or hashtag.");
  }

  const adapters = SOURCE_ADAPTERS.filter(
    (adapter) => adapter.enabled() && (!sourceIds || sourceIds.includes(adapter.id)),
  );

  const statuses: SourceStatus[] = [];
  const postsBySourceId = new Map<string, RawPost>();

  await Promise.all(
    adapters.map(async (adapter) => {
      try {
        // Keywords run sequentially within a source to respect rate limits.
        let fetched = 0;
        for (const keyword of keywords) {
          const posts = await adapter.search(keyword, RESULTS_PER_KEYWORD);
          fetched += posts.length;
          for (const post of posts) {
            postsBySourceId.set(`${post.source}:${post.sourcePostId}`, post);
          }
        }
        statuses.push({ source: adapter.id, ok: true, fetched });
      } catch (error) {
        statuses.push({
          source: adapter.id,
          ok: false,
          fetched: 0,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }),
  );

  const scored: ScoredPost[] = [];
  let filteredOut = 0;
  for (const post of postsBySourceId.values()) {
    const relevance = scoreRelevance(post.text);
    if (relevance.score >= DEFAULT_THRESHOLD) {
      scored.push({ ...post, event: relevance.event, score: relevance.score });
    } else {
      filteredOut++;
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const kept = scored.slice(0, MAX_LEADS);

  const search = await createSearch(query);
  const leads = await upsertLeads(search.id, kept);

  return { search, leads, sourceStatuses: statuses, filteredOut };
}
