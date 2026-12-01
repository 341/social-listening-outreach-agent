import type { Lead, LifeEvent, SourceId } from "../types";

/**
 * Template-based reply generator — the no-API-key fallback.
 *
 * Every draft follows the same rules the LLM is given:
 * - lead with genuine human warmth about *their* moment, not our product;
 * - be transparent about who we are;
 * - never pressure, never quote prices, ask at most one soft question;
 * - for bereavement: condolences and practical help only, no product mention.
 *
 * Drafts are starting points — a human edits and approves every message, and
 * nothing is ever sent by the app.
 */

const PLATFORM_NAMES: Record<SourceId, string> = {
  hackernews: "Hacker News",
  mastodon: "Mastodon",
  bluesky: "Bluesky",
};

/** "throwaway_newdad" -> "throwaway_newdad"; "Jamie R." -> "Jamie" */
function firstName(author: string): string {
  const cleaned = author.replace(/^@/, "").trim();
  const first = cleaned.split(/\s+/)[0];
  return first.replace(/[.,;:]$/, "") || cleaned;
}

const TEMPLATES: Record<LifeEvent, (name: string, platform: string) => string> = {
  new_baby: (name, platform) =>
    `Hi ${name}, I came across your post on ${platform} — congratulations on the new arrival! Those first weeks are a blur of no sleep and a lot of love. ` +
    `In the interest of being upfront: I work at Amanet, a life-insurance company, and a new baby is the moment many parents first think about a financial safety net for their family. ` +
    `No pitch and no pressure — if it would ever be helpful, I'm happy to share a plain-English overview of what new parents usually consider, and if not, no worries at all. Enjoy the newborn bubble!`,

  home_purchase: (name, platform) =>
    `Hi ${name}, saw your post on ${platform} — congratulations on the new home, that's a huge milestone! ` +
    `Being upfront about who I am: I work at Amanet, a life-insurance company. A lot of people revisit their financial protection after taking on a mortgage, so this seemed like a reasonable moment to say hello. ` +
    `Zero pressure — if you'd ever like a short, jargon-free rundown of what new homeowners usually think about, I'm glad to share it. Either way, enjoy settling in!`,

  bereavement: (name, platform) =>
    `Hi ${name}, I read your post on ${platform} and I'm so sorry for your loss. There's nothing anyone can say online that makes this easier, but I didn't want to scroll past it either. ` +
    `If the practical side — paperwork, accounts, who to notify — ever feels overwhelming, I work in the insurance world and I'm happy to point you to free resources or answer questions, with no agenda attached. ` +
    `Please take care of yourself, and ignore this entirely if it's not welcome right now.`,

  marriage: (name, platform) =>
    `Hi ${name}, came across your post on ${platform} — congratulations to you both! ` +
    `To be transparent: I work at Amanet, a life-insurance company, and marriage is one of those moments when people often review how they'd look after each other financially. ` +
    `Absolutely no pressure — if a short, plain-English overview of what newlyweds usually consider would ever be useful, just say the word. Wishing you both a wonderful start!`,

  new_business: (name, platform) =>
    `Hi ${name}, saw your post on ${platform} — congratulations on taking the leap, starting something of your own takes real courage. ` +
    `In the spirit of transparency: I work at Amanet, a life-insurance company. Founders often discover their old employer benefits (including life cover) disappeared with the job, so this felt like a fair moment to reach out. ` +
    `No pitch — if it would help, I can share a short overview of what self-employed people usually put in place. Either way, good luck with the launch!`,

  other: (name, platform) =>
    `Hi ${name}, I came across your post on ${platform} and it resonated — thanks for sharing it. ` +
    `To be upfront, I work at Amanet, a life-insurance company, and part of my job is simply listening to what people are going through at big life moments. ` +
    `If there's ever anything a plain-English explainer about financial protection could help with, I'm happy to share one — and if not, no worries at all. Wishing you the best!`,
};

export function templateReply(lead: Pick<Lead, "author" | "event" | "source">): string {
  const name = firstName(lead.author);
  const platform = PLATFORM_NAMES[lead.source];
  return TEMPLATES[lead.event](name, platform);
}
