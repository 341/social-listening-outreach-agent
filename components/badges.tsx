import type { LeadStatus, LifeEvent, SourceId } from "@/lib/types";
import { LIFE_EVENT_LABELS } from "@/lib/types";

/** Small presentational badges shared by the search results and the inbox. */

const EVENT_STYLES: Record<LifeEvent, string> = {
  new_baby: "bg-pink-50 text-pink-700 ring-pink-200",
  home_purchase: "bg-amber-50 text-amber-700 ring-amber-200",
  bereavement: "bg-slate-100 text-slate-700 ring-slate-300",
  marriage: "bg-violet-50 text-violet-700 ring-violet-200",
  new_business: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  other: "bg-zinc-100 text-zinc-600 ring-zinc-200",
};

export function EventBadge({ event }: { event: LifeEvent }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${EVENT_STYLES[event]}`}
    >
      {LIFE_EVENT_LABELS[event]}
    </span>
  );
}

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-blue-50 text-blue-700 ring-blue-200",
  drafted: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  dismissed: "bg-zinc-100 text-zinc-500 ring-zinc-200",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export const SOURCE_LABELS: Record<SourceId, string> = {
  hackernews: "Hacker News",
  mastodon: "Mastodon",
  bluesky: "Bluesky",
};

export function SourceBadge({ source }: { source: SourceId }) {
  return (
    <span className="inline-flex items-center rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-white">
      {SOURCE_LABELS[source]}
    </span>
  );
}
