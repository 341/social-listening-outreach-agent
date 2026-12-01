import type { RawPost } from "../types";
import { fetchJson } from "./http";

/**
 * Bluesky adapter, via the official public AppView API (no key required).
 * Docs: https://docs.bsky.app/docs/api/app-bsky-feed-search-posts
 *
 * Only public posts are returned by this endpoint. Note: the AppView blocks
 * some datacenter IP ranges; the search orchestrator surfaces that as a
 * per-source error instead of failing the whole search.
 */

interface BlueskyPost {
  uri: string; // at://<did>/app.bsky.feed.post/<rkey>
  author: {
    did: string;
    handle: string;
    displayName?: string;
  };
  record: {
    text?: string;
    createdAt?: string;
  };
}

interface SearchPostsResponse {
  posts: BlueskyPost[];
}

/** at://did:plc:xyz/app.bsky.feed.post/abc -> https://bsky.app/profile/<handle>/post/abc */
export function blueskyPostUrl(uri: string, handle: string): string {
  const rkey = uri.split("/").pop() ?? "";
  return `https://bsky.app/profile/${handle}/post/${rkey}`;
}

/** Pure parsing step, unit-tested against a schema-shaped fixture. */
export function parseBluesky(response: SearchPostsResponse): RawPost[] {
  return response.posts
    .map((post) => ({
      source: "bluesky" as const,
      sourcePostId: post.uri,
      author: post.author.displayName || post.author.handle,
      authorUrl: `https://bsky.app/profile/${post.author.handle}`,
      text: post.record.text ?? "",
      url: blueskyPostUrl(post.uri, post.author.handle),
      postedAt: post.record.createdAt ?? new Date().toISOString(),
    }))
    .filter((post) => post.text.length > 0);
}

export async function searchBluesky(keyword: string, limit: number): Promise<RawPost[]> {
  const url =
    "https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?" +
    new URLSearchParams({ q: keyword, limit: String(limit), sort: "latest" });
  return parseBluesky(await fetchJson<SearchPostsResponse>(url));
}
