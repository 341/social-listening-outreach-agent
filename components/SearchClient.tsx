"use client";

import { useState } from "react";
import type { Lead, SourceId, SourceStatus } from "@/lib/types";
import { LeadCard } from "./LeadCard";
import { SOURCE_LABELS } from "./badges";

export interface SourceOption {
  id: SourceId;
  label: string;
  description: string;
  enabled: boolean;
  disabledReason?: string;
}

interface SearchResult {
  leads: Lead[];
  sourceStatuses: SourceStatus[];
  filteredOut: number;
}

const EXAMPLE_QUERIES = ["new baby", "bought our first house", "lost my dad", "started a business"];

export function SearchClient({
  sources,
  llmConfigured,
}: {
  sources: SourceOption[];
  llmConfigured: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<SourceId[]>(
    sources.filter((source) => source.enabled).map((source) => source.id),
  );
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleSource(id: SourceId) {
    setSelected((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id],
    );
  }

  async function runSearch(searchQuery: string) {
    const trimmed = searchQuery.trim();
    if (!trimmed || searching) return;
    setSearching(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, sources: selected }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Search failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          runSearch(query);
        }}
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
      >
        <label htmlFor="query" className="block text-sm font-medium text-zinc-700">
          Keywords or hashtags <span className="text-zinc-400">(comma-separated)</span>
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='e.g. "new baby, first home" or "#newbaby"'
            className="w-full rounded-xl border border-zinc-300 px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            disabled={searching || query.trim().length === 0 || selected.length === 0}
            className="shrink-0 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          Try:
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuery(example);
                runSearch(example);
              }}
              className="rounded-full border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 hover:border-indigo-300 hover:text-indigo-700"
            >
              {example}
            </button>
          ))}
        </div>

        <fieldset className="mt-4">
          <legend className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Sources (official public APIs only)
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {sources.map((source) => (
              <label
                key={source.id}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
                  source.enabled
                    ? "cursor-pointer border-zinc-200 hover:border-indigo-300"
                    : "border-dashed border-zinc-200 opacity-60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={source.enabled && selected.includes(source.id)}
                  disabled={!source.enabled}
                  onChange={() => toggleSource(source.id)}
                  className="mt-0.5 h-4 w-4 accent-indigo-600"
                />
                <span>
                  <span className="font-medium text-zinc-800">{source.label}</span>
                  <span className="block text-xs text-zinc-500">
                    {source.enabled ? source.description : source.disabledReason}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {!llmConfigured && (
          <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500 ring-1 ring-inset ring-zinc-200">
            No OPENAI_API_KEY configured — reply drafts will use the built-in
            templates instead of an LLM. The full workflow still works.
          </p>
        )}
      </form>

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {error}
        </p>
      )}

      {searching && (
        <p className="mt-6 animate-pulse text-sm text-zinc-500">
          Searching public posts and scoring them for life-event relevance…
        </p>
      )}

      {result && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-zinc-900">
              {result.leads.length} relevant {result.leads.length === 1 ? "post" : "posts"}
            </h2>
            <span className="text-xs text-zinc-500">
              ({result.filteredOut} filtered out as noise)
            </span>
            <div className="ml-auto flex flex-wrap gap-1.5">
              {result.sourceStatuses.map((status) => (
                <span
                  key={status.source}
                  title={status.error}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                    status.ok
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-red-50 text-red-700 ring-red-200"
                  }`}
                >
                  {SOURCE_LABELS[status.source]}:{" "}
                  {status.ok ? `${status.fetched} fetched` : "unavailable"}
                </span>
              ))}
            </div>
          </div>

          {result.leads.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-8 text-center text-sm text-zinc-500">
              Nothing relevant found. Try broader keywords (e.g. “new baby”,
              “first home”), or check the source statuses above.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {result.leads.map((lead) => (
                <LeadCard key={lead.id} lead={lead} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
