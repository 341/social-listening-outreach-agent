"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lead, LeadStatus } from "@/lib/types";
import { LEAD_STATUSES } from "@/lib/types";
import { LeadCard } from "./LeadCard";

/**
 * The review inbox: every saved lead, filterable by workflow status.
 * Counts update live as leads are approved/dismissed in place.
 */
export function InboxClient() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [filter, setFilter] = useState<LeadStatus | "all">("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/leads")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load leads.");
        setLeads(data.leads);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load leads."));
  }, []);

  const counts = useMemo(() => {
    const byStatus = { all: leads?.length ?? 0 } as Record<LeadStatus | "all", number>;
    for (const status of LEAD_STATUSES) {
      byStatus[status] = leads?.filter((lead) => lead.status === status).length ?? 0;
    }
    return byStatus;
  }, [leads]);

  const visible = useMemo(
    () => (leads ?? []).filter((lead) => filter === "all" || lead.status === filter),
    [leads, filter],
  );

  function handleChanged(updated: Lead) {
    setLeads((current) =>
      (current ?? []).map((lead) => (lead.id === updated.id ? updated : lead)),
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {(["all", ...LEAD_STATUSES] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize ${
              filter === status
                ? "bg-zinc-900 text-white"
                : "bg-white text-zinc-600 ring-1 ring-inset ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {status} <span className="opacity-60">({counts[status]})</span>
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {error}
        </p>
      )}

      {leads === null && !error && (
        <p className="mt-6 animate-pulse text-sm text-zinc-500">Loading leads…</p>
      )}

      {leads !== null && visible.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-center text-sm text-zinc-500">
          {leads.length === 0
            ? "No leads yet — run a search to find people discussing life events."
            : `No leads with status “${filter}”.`}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {visible.map((lead) => (
          <LeadCard key={`${lead.id}-${lead.status}`} lead={lead} onChanged={handleChanged} />
        ))}
      </div>
    </div>
  );
}
