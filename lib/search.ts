/** Results fetched per keyword per source — keeps us polite to the APIs. */
const RESULTS_PER_KEYWORD = 20;
/** Max keywords per search, to bound fan-out. */
const MAX_KEYWORDS = 5;
/** Max leads persisted per search run. */
const MAX_LEADS = 50;

// Referenced by runSearch in the next commit.
void RESULTS_PER_KEYWORD;
void MAX_LEADS;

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
