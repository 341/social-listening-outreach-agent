import type { Lead } from "../types";
import { templateReply } from "./templates";

/**
 * Reply suggestion. Today there is one strategy — the hand-written templates —
 * so the whole workflow runs with zero API keys. An LLM generator can slot in
 * behind the same interface later, which is why the generator is labelled.
 *
 * Either way the result is only a DRAFT stored for human review — there is no
 * send functionality anywhere in this codebase.
 */

export type ReplyGenerator = "llm" | "template";

export interface ReplySuggestion {
  text: string;
  generator: ReplyGenerator;
}

export async function suggestReply(lead: Lead): Promise<ReplySuggestion> {
  return { text: templateReply(lead), generator: "template" };
}
