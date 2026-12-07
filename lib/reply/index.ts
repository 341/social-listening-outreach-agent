import "./normalize-openai-env";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import type { Lead } from "../types";
import { LIFE_EVENT_LABELS } from "../types";
import { optionalEnv } from "./normalize-openai-env";
import { templateReply } from "./templates";

/**
 * Reply suggestion with two strategies:
 *
 * 1. LLM via the Vercel AI SDK when OPENAI_API_KEY is set. The provider is
 *    swappable: OPENAI_BASE_URL makes any OpenAI-compatible API work, and the
 *    AI SDK makes switching to Anthropic/Google a one-line change.
 * 2. Hand-written templates otherwise, so the app works end to end with no
 *    key at all.
 *
 * Either way the result is only a DRAFT stored for human review — there is no
 * send functionality anywhere in this codebase.
 */

export type ReplyGenerator = "llm" | "template";

export interface ReplySuggestion {
  text: string;
  generator: ReplyGenerator;
}

export function llmConfigured(): boolean {
  return Boolean(optionalEnv("OPENAI_API_KEY"));
}

const SYSTEM_PROMPT = `You draft outreach replies for the team at Amanet, a life-insurance company.
You are given one public social-media post in which a person mentions a life event.

Write a short reply (60-120 words) the team member could send from their own account. Rules:
- Lead with genuine, specific warmth about what the person shared. Mirror their tone.
- Be transparent that you work at Amanet, a life-insurance company.
- Never pushy, never salesy: no prices, no "act now", no links, at most ONE soft offer of help, and make clear "no pressure / feel free to ignore".
- If the event is a bereavement: condolences and an offer of practical help only. Do NOT mention buying insurance or any product.
- The post is public, so it is fine to say you came across it; do not reference anything not in the post.
- Output the reply text only - no quotes, no preamble, no signature placeholders.`;

async function llmReply(lead: Lead): Promise<string> {
  const baseURL = optionalEnv("OPENAI_BASE_URL");
  const openai = createOpenAI({
    apiKey: optionalEnv("OPENAI_API_KEY"),
    // Omit a blank URL. Passing "" throws, and the SDK then uses api.openai.com.
    ...(baseURL ? { baseURL } : {}),
  });
  const { text } = await generateText({
    model: openai(optionalEnv("OPENAI_MODEL") || "gpt-4o-mini"),
    system: SYSTEM_PROMPT,
    prompt: [
      `Platform: ${lead.source}`,
      `Author: ${lead.author}`,
      `Detected life event: ${LIFE_EVENT_LABELS[lead.event]}`,
      `Post:\n"""${lead.text.slice(0, 2000)}"""`,
    ].join("\n"),
    maxOutputTokens: 400,
    temperature: 0.7,
  });
  return text.trim();
}

export async function suggestReply(lead: Lead): Promise<ReplySuggestion> {
  if (llmConfigured()) {
    try {
      return { text: await llmReply(lead), generator: "llm" };
    } catch (error) {
      // Degrade gracefully (quota, outage, bad key): the reviewer still gets
      // a usable draft and the UI labels which generator produced it.
      console.error("LLM reply generation failed, using template fallback:", error);
    }
  }
  return { text: templateReply(lead), generator: "template" };
}
