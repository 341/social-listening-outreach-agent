import type { RawPost, SourceId } from "../types";
import { searchBluesky } from "./bluesky";
import { searchHackerNews } from "./hackernews";
import { mastodonInstance, searchMastodon } from "./mastodon";

/**
 * Pluggable source adapter interface. Each adapter wraps one platform's
 * official public API. Adding a platform = adding one file with a pure
 * parse function plus an entry here.
 */
export interface SourceAdapter {
  id: SourceId;
  label: string;
  /** Short note shown in the UI about what this source covers. */
  description: string;
  /** Whether the adapter can run with the current configuration. */
  enabled: () => boolean;
  /** Reason shown when disabled. */
  disabledReason?: string;
  /** Search one keyword. Throws on failure; the orchestrator isolates errors per source. */
  search: (keyword: string, limit: number) => Promise<RawPost[]>;
}

export const SOURCE_ADAPTERS: SourceAdapter[] = [
  {
    id: "hackernews",
    label: "Hacker News",
    description: "Official Algolia search API — stories and comments, no key needed.",
    enabled: () => true,
    search: searchHackerNews,
  },
  {
    id: "mastodon",
    label: "Mastodon",
    description: `Public hashtag timelines on ${mastodonInstance().replace("https://", "")} — official API, no key needed.`,
    enabled: () => true,
    search: searchMastodon,
  },
  {
    id: "bluesky",
    label: "Bluesky",
    description: "Official public AppView search API — no key needed.",
    enabled: () => true,
    search: searchBluesky,
  },
];

export function getAdapter(id: SourceId): SourceAdapter | undefined {
  return SOURCE_ADAPTERS.find((adapter) => adapter.id === id);
}
