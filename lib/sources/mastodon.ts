import type { RawPost } from "../types";
import { fetchJson, stripHtml } from "./http";

/**
 * Mastodon adapter, via the official public REST API.
 * Docs: https://docs.joinmastodon.org/methods/timelines/#tag
 *
 * Public hashtag timelines require no authentication. Full-text status
 * search does require a user token on most instances, so we turn each
 * keyword into a hashtag candidate ("new baby" -> #newbaby) and read the
 * public tag timeline. The instance is configurable via env var.
 */

const DEFAULT_INSTANCE = "https://mastodon.social";

export function mastodonInstance(): string {
  return (process.env.MASTODON_INSTANCE || DEFAULT_INSTANCE).replace(/\/$/, "");
}

interface MastodonStatus {
  id: string;
  created_at: string;
  url: string | null;
  uri: string;
  content: string;
  visibility: string;
  account: {
    acct: string;
    display_name: string;
    url: string;
  };
}

/** "new baby" -> "newbaby"; already-tagged input "#NewBaby" -> "newbaby". */
export function keywordToHashtag(keyword: string): string {
  return keyword.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Pure parsing step, unit-tested against a captured API response. */
export function parseMastodon(statuses: MastodonStatus[]): RawPost[] {
  return statuses
    .filter((status) => status.visibility === "public")
    .map((status) => ({
      source: "mastodon" as const,
      sourcePostId: status.uri, // globally unique across federated instances
      author: status.account.display_name || status.account.acct,
      authorUrl: status.account.url,
      text: stripHtml(status.content),
      url: status.url ?? status.uri,
      postedAt: status.created_at,
    }))
    .filter((post) => post.text.length > 0);
}

export async function searchMastodon(keyword: string, limit: number): Promise<RawPost[]> {
  const tag = keywordToHashtag(keyword);
  if (!tag) return [];
  const url = `${mastodonInstance()}/api/v1/timelines/tag/${encodeURIComponent(tag)}?limit=${limit}`;
  return parseMastodon(await fetchJson<MastodonStatus[]>(url));
}
