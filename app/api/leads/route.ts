import { NextResponse } from "next/server";
import { listLeads } from "@/lib/db";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types";

/** GET /api/leads?status=new|drafted|approved|dismissed — the review inbox. */
export async function GET(request: Request) {
  const statusParam = new URL(request.url).searchParams.get("status");
  if (statusParam && !LEAD_STATUSES.includes(statusParam as LeadStatus)) {
    return NextResponse.json({ error: `Unknown status '${statusParam}'.` }, { status: 400 });
  }
  const leads = await listLeads((statusParam as LeadStatus) ?? undefined);
  return NextResponse.json({ leads });
}
