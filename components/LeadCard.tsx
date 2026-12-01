import type { Lead } from "@/lib/types";
import { EventBadge, SourceBadge, StatusBadge } from "./badges";

/**
 * One lead found by a search. The human review controls (drafting, approve,
 * dismiss) land together with the review inbox; for now the card shows the
 * post read-only with a link back to the original.
 */
export function LeadCard({ lead }: { lead: Lead }) {
  const postedDate = new Date(lead.postedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge source={lead.source} />
        <EventBadge event={lead.event} />
        <StatusBadge status={lead.status} />
        <span className="text-xs text-zinc-500">
          relevance {(lead.score * 100).toFixed(0)}%
        </span>
        <span className="ml-auto text-xs text-zinc-500">{postedDate}</span>
      </div>

      <div className="mt-3 flex items-baseline gap-2 text-sm">
        {lead.authorUrl ? (
          <a
            href={lead.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-zinc-900 hover:underline"
          >
            {lead.author}
          </a>
        ) : (
          <span className="font-semibold text-zinc-900">{lead.author}</span>
        )}
        <a
          href={lead.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-indigo-600 hover:underline"
        >
          Open original post ↗
        </a>
      </div>

      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
        {lead.text.length > 600 ? `${lead.text.slice(0, 600)}…` : lead.text}
      </p>

      {lead.event === "bereavement" && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
          Sensitive: this person may be grieving. Drafts avoid any product
          mention — please review with extra care before reaching out.
        </p>
      )}
    </article>
  );
}
