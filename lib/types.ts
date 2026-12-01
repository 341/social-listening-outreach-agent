/**
 * Shared domain types for the Social Listening Outreach Agent.
 */

/** Identifier for each supported social platform adapter. */
export type SourceId = "hackernews" | "mastodon" | "bluesky";

/** A post as returned by a source adapter, before scoring or persistence. */
export interface RawPost {
  source: SourceId;
  /** Unique id of the post within its source (used for de-duplication). */
  sourcePostId: string;
  author: string;
  /** Public profile URL of the author, when the platform provides one. */
  authorUrl: string | null;
  /** Plain text of what the person said. */
  text: string;
  /** Link to the original public post. */
  url: string;
  /** ISO 8601 timestamp of when the post was published. */
  postedAt: string;
}

/** Life events that are relevant to a life-insurance conversation. */
export type LifeEvent =
  | "new_baby"
  | "home_purchase"
  | "bereavement"
  | "marriage"
  | "new_business"
  | "other";

export const LIFE_EVENT_LABELS: Record<LifeEvent, string> = {
  new_baby: "New baby",
  home_purchase: "Home purchase",
  bereavement: "Bereavement",
  marriage: "Marriage",
  new_business: "New business",
  other: "Other",
};

/** Result of scoring a post for life-event relevance. */
export interface RelevanceResult {
  event: LifeEvent;
  /** 0..1 — how likely this is a real person describing a real life event. */
  score: number;
  /** Human-readable signals that contributed to the score (for transparency). */
  signals: string[];
}

/**
 * Review workflow statuses. There is intentionally no "sent" status and no
 * send code path anywhere in the app: a human copies the approved message
 * and sends it manually from their own account.
 */
export type LeadStatus = "new" | "drafted" | "approved" | "dismissed";

export const LEAD_STATUSES: LeadStatus[] = [
  "new",
  "drafted",
  "approved",
  "dismissed",
];

/** A scored post persisted for human review. */
export interface Lead extends RawPost {
  id: number;
  searchId: number;
  event: LifeEvent;
  score: number;
  status: LeadStatus;
  /** Editable reply draft. Never sent by the app. */
  draftText: string | null;
  createdAt: string;
}

export interface Search {
  id: number;
  query: string;
  createdAt: string;
}

/** Per-source outcome of a search run, surfaced in the UI. */
export interface SourceStatus {
  source: SourceId;
  ok: boolean;
  /** Number of posts fetched (before relevance filtering). */
  fetched: number;
  error?: string;
}
