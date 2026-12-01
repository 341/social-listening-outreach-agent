import { NextResponse } from "next/server";
import { getLead, updateLead } from "@/lib/db";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types";

/**
 * PATCH /api/leads/:id  { status?: LeadStatus, draftText?: string }
 * The human review workflow: edit the draft, approve, or dismiss.
 * (There is deliberately no endpoint that sends anything.)
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Invalid lead id." }, { status: 400 });
  }

  let body: { status?: LeadStatus; draftText?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.status !== undefined && !LEAD_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: `Unknown status '${body.status}'.` }, { status: 400 });
  }
  if (body.draftText !== undefined && typeof body.draftText !== "string") {
    return NextResponse.json({ error: "draftText must be a string." }, { status: 400 });
  }

  const existing = await getLead(id);
  if (!existing) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  const lead = await updateLead(id, { status: body.status, draftText: body.draftText });
  return NextResponse.json({ lead });
}
