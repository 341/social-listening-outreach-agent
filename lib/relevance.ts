import type { LifeEvent, RelevanceResult } from "./types";

/**
 * Rule-based relevance scoring.
 *
 * Deliberately not an ML model: the rules are transparent, deterministic,
 * cheap to run on every post, and easy to tune in a code review. The LLM is
 * reserved for the harder problem (writing an empathetic reply).
 *
 * A post scores well when it looks like a *person* describing a *life event*
 * in the first person, and badly when it looks like news, marketing, or
 * someone selling something themselves.
 */

interface EventRule {
  event: Exclude<LifeEvent, "other">;
  /** Strong signals: the event happening to the author. */
  strong: RegExp[];
  /** Weak signals: the topic is present but may not be first-hand. */
  weak: RegExp[];
}

const EVENT_RULES: EventRule[] = [
  {
    event: "new_baby",
    strong: [
      /\b(we|i)('re| are| am)? (expecting|having) (a|our|twins)/i,
      /\b(our|my) (first|second|third|new)? ?(baby|child|son|daughter) (was born|arrived|is due)/i,
      /\bjust (had|welcomed) (a|our|my|twins)? ?(baby|son|daughter|little one)/i,
      /\b(became|becoming|i'?m) a (dad|father|mom|mum|mother|parent)\b/i,
      /\bnewborn\b/i,
    ],
    weak: [/\bnew ?baby\b/i, /\bpregnan(t|cy)\b/i, /\bmaternity|paternity\b/i, /\bnew ?parent/i],
  },
  {
    event: "home_purchase",
    strong: [
      /\b(we|i) (just )?(bought|closed on|purchased) (a|our|my) (first )?(house|home|apartment|flat|condo)/i,
      /\b(our|my) (first|new) (house|home|mortgage)\b/i,
      /\bgot (the keys|our keys|approved for a mortgage)\b/i,
      /\bfirst[- ]time (home ?buyer|homeowner)/i,
    ],
    weak: [/\bfirst ?home\b/i, /\bhome ?buy(er|ing)\b/i, /\bmortgage\b/i, /\bhouse ?hunting\b/i],
  },
  {
    event: "bereavement",
    strong: [
      /\b(lost|losing) (my|our) (dad|father|mom|mum|mother|husband|wife|partner|brother|sister|son|daughter|parent)/i,
      /\b(my|our) (dad|father|mom|mum|mother|husband|wife|partner|grandm\w+|grandf\w+) (just )?(passed away|died)/i,
      /\bpassed away (last|this|yesterday|recently)/i,
      /\b(grieving|grief|mourning) (the loss|my|our|for)/i,
      /\bfuneral (for|of) (my|our)/i,
    ],
    weak: [/\bgrief\b/i, /\bbereave(d|ment)\b/i, /\bcondolences\b/i, /\bpassed away\b/i],
  },
  {
    event: "marriage",
    strong: [
      /\b(we|i) (just )?(got|getting) (married|engaged)\b/i,
      /\b(my|our) wedding (is|was|day)\b/i,
      /\bjust proposed\b|\bsaid yes\b/i,
      /\b(became|becoming) (husband|wife) and (husband|wife)\b/i,
    ],
    weak: [/\bnewlywed/i, /\bengag(ed|ement)\b/i, /\bwedding\b/i, /\bfianc(é|e|ée)\b/i],
  },
  {
    event: "new_business",
    strong: [
      /\b(we|i) (just )?(started|launched|founded|opened|incorporated|registered) (a|my|our) (business|company|startup|llc|shop|agency|studio)/i,
      /\b(quit|left) my job to (start|launch|go)/i,
      /\bwent (full[- ]time|all in) on (my|our|the) (business|startup|side ?project)/i,
      /\b(my|our) (new|own|first) (business|company|startup)\b/i,
    ],
    weak: [/\bstarting a business\b/i, /\bself[- ]employed\b/i, /\bentrepreneur/i, /\bsolo ?founder\b/i, /\bside ?hustle\b/i],
  },
];

/** First-person voice: suggests a real person talking about their own life. */
const FIRST_PERSON = /\b(i|i'm|i've|we|we're|we've|my|our|me)\b/i;

/**
 * Signals that the post is NOT a person sharing a life event:
 * news headlines, marketing, listings, people selling services.
 */
const NOISE_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(breaking|headline|press release|reports?:)\b/i, label: "news language" },
  { pattern: /\b(discount|promo ?code|giveaway|% ?off|sale ends|limited time|buy now)\b/i, label: "marketing language" },
  { pattern: /\b(for sale|listing|listed at|zillow|realtor\.com|open house)\b/i, label: "property listing" },
  { pattern: /\b(we('re| are) hiring|job opening|apply now|dm for rates)\b/i, label: "hiring/sales post" },
  { pattern: /\b(subscribe|sign up for (our|my) newsletter|link in bio)\b/i, label: "self-promotion" },
  { pattern: /\b(life insurance (quotes?|rates?|agents?)|insurance (sales|leads))\b/i, label: "insurance industry post" },
];

export interface ScoreOptions {
  /** Minimum score for a post to be kept. */
  threshold?: number;
}

export const DEFAULT_THRESHOLD = 0.3;

/**
 * Score a post's text for life-event relevance.
 *
 * Scoring: strong event match 0.6, weak event match 0.3 (strongest event
 * wins), +0.2 first-person voice, +0.1 comfortable length, -0.3 per noise
 * signal. Clamped to 0..1.
 */
export function scoreRelevance(text: string): RelevanceResult {
  const signals: string[] = [];
  let best: { event: LifeEvent; points: number } = { event: "other", points: 0 };

  for (const rule of EVENT_RULES) {
    const strongHit = rule.strong.find((re) => re.test(text));
    const weakHit = strongHit ? undefined : rule.weak.find((re) => re.test(text));
    const points = strongHit ? 0.6 : weakHit ? 0.3 : 0;
    if (points > best.points) {
      best = { event: rule.event, points };
    }
  }
  if (best.points > 0) {
    signals.push(
      `${best.event.replace("_", " ")} ${best.points >= 0.6 ? "(first-hand)" : "(topic match)"}`,
    );
  }

  let score = best.points;

  if (FIRST_PERSON.test(text)) {
    score += 0.2;
    signals.push("first-person voice");
  }

  // Very short posts rarely carry enough context to write a genuine reply.
  if (text.trim().length >= 80) {
    score += 0.1;
    signals.push("substantive length");
  }

  for (const { pattern, label } of NOISE_PATTERNS) {
    if (pattern.test(text)) {
      score -= 0.3;
      signals.push(`noise: ${label}`);
    }
  }

  return {
    event: best.event,
    score: Math.min(1, Math.max(0, Number(score.toFixed(2)))),
    signals,
  };
}

/** Convenience: score and apply the keep/drop threshold. */
export function isRelevant(text: string, options: ScoreOptions = {}): boolean {
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;
  return scoreRelevance(text).score >= threshold;
}
