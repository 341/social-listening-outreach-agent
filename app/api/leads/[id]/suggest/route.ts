import { NextResponse } from "next/server";
import { getLead, updateLead } from "@/lib/db";
import { suggestReply } from "@/lib/reply";

/**
 * POST /api/leads/:id/suggest
 * Generates a reply DRAFT (LLM when configured, template otherwise), stores
 * it on the lead and moves it to 'drafted'. The draft is never sent — a human
 * reviews, edits and (if they choose) copies it to send manually.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Invalid lead id." }, { status: 400 });
  }

  const lead = await getLead(id);
  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  const suggestion = await suggestReply(lead);
  const updated = await updateLead(id, {
    draftText: suggestion.text,
    // Dismissed leads stay dismissed even if someone regenerates a draft.
    status: lead.status === "dismissed" ? "dismissed" : "drafted",
  });

  return NextResponse.json({ lead: updated, generator: suggestion.generator });
}
