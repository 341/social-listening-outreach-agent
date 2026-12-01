/** Small fetch helper shared by all source adapters. */

const USER_AGENT = "social-listening-outreach-agent/0.1 (take-home demo; respectful, read-only)";

export const FETCH_TIMEOUT_MS = 10_000;

/**
 * GET a JSON endpoint with a timeout and an honest User-Agent.
 * Throws a descriptive error on non-2xx responses so the caller can surface
 * per-source failures in the UI instead of failing the whole search.
 */
export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    // Public-data search results should always be fresh.
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
  }
  return (await response.json()) as T;
}

/** Strip HTML tags and decode common entities (HN and Mastodon return HTML). */
export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}
