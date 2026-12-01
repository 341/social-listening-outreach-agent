"use client";

import { useState } from "react";
import type { Lead } from "@/lib/types";
import { EventBadge, SourceBadge, StatusBadge } from "./badges";

/**
 * One lead in the human review workflow.
 *
 * All the person-in-the-loop controls live here: suggest a draft, edit it,
 * approve, dismiss, copy the final text to the clipboard, and open the
 * original post to reply manually. There is intentionally no send button —
 * this app never contacts anyone.
 */
export function LeadCard({
  lead: initialLead,
  onChanged,
}: {
  lead: Lead;
  onChanged?: (lead: Lead) => void;
}) {
  const [lead, setLead] = useState(initialLead);
  const [draft, setDraft] = useState(initialLead.draftText ?? "");
  const [generator, setGenerator] = useState<"llm" | "template" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function apply(updated: Lead) {
    setLead(updated);
    setDraft(updated.draftText ?? "");
    onChanged?.(updated);
  }

  async function suggest() {
    setBusy("suggest");
    setError(null);
    try {
      const response = await fetch(`/api/leads/${lead.id}/suggest`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not generate a draft.");
      setGenerator(data.generator);
      apply(data.lead);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a draft.");
    } finally {
      setBusy(null);
    }
  }

  async function patch(changes: { status?: Lead["status"]; draftText?: string }, action: string) {
    setBusy(action);
    setError(null);
    try {
      const response = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Update failed.");
      apply(data.lead);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(null);
    }
  }

  async function copyDraft() {
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const draftDirty = draft !== (lead.draftText ?? "");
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

      <div className="mt-4 border-t border-zinc-100 pt-4">
        {lead.draftText === null && !busy ? (
          <button
            onClick={suggest}
            disabled={busy !== null}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            Suggest reply
          </button>
        ) : (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor={`draft-${lead.id}`}
                className="text-xs font-semibold uppercase tracking-wide text-zinc-500"
              >
                Reply draft — review &amp; edit before sending manually
              </label>
              {generator && (
                <span className="text-xs text-zinc-400">
                  {generator === "llm" ? "AI-generated" : "template-generated"}
                </span>
              )}
            </div>
            <textarea
              id={`draft-${lead.id}`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={5}
              className="w-full rounded-xl border border-zinc-300 p-3 text-sm leading-relaxed text-zinc-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              placeholder={busy === "suggest" ? "Generating a draft…" : "Write or generate a draft…"}
              disabled={busy === "suggest"}
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                onClick={suggest}
                disabled={busy !== null}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
              >
                {busy === "suggest" ? "Generating…" : "Regenerate"}
              </button>
              {draftDirty && (
                <button
                  onClick={() => patch({ draftText: draft }, "save")}
                  disabled={busy !== null}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                >
                  {busy === "save" ? "Saving…" : "Save edits"}
                </button>
              )}
              {lead.status !== "approved" && lead.status !== "dismissed" && (
                <button
                  onClick={() => patch({ status: "approved", draftText: draft }, "approve")}
                  disabled={busy !== null || draft.trim().length === 0}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {busy === "approve" ? "Approving…" : "Approve"}
                </button>
              )}
              {draft.trim().length > 0 && (
                <button
                  onClick={copyDraft}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  {copied ? "Copied ✓" : "Copy message"}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-2 flex gap-2">
          {lead.status !== "dismissed" ? (
            <button
              onClick={() => patch({ status: "dismissed" }, "dismiss")}
              disabled={busy !== null}
              className="text-sm font-medium text-zinc-400 hover:text-zinc-600 disabled:opacity-50"
            >
              {busy === "dismiss" ? "Dismissing…" : "Dismiss"}
            </button>
          ) : (
            <button
              onClick={() => patch({ status: lead.draftText ? "drafted" : "new" }, "restore")}
              disabled={busy !== null}
              className="text-sm font-medium text-zinc-400 hover:text-zinc-600 disabled:opacity-50"
            >
              {busy === "restore" ? "Restoring…" : "Restore"}
            </button>
          )}
        </div>

        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </article>
  );
}
