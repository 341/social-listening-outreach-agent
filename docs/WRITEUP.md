# Write-up — Social Listening Outreach Agent

> One page on the decisions made, what I'd build next, and where AI helped.
> Sections marked **[PERSONAL — fill in]** need my own words before submission.

## Decisions I made, and why

- **Official public APIs only, behind one adapter interface.** Hacker News
  (Algolia API), Mastodon (public tag timelines) and Bluesky (public AppView
  search) all work without keys, so the deployed demo works out of the box —
  and respecting platform terms was a hard requirement, so no scraping and
  no unofficial endpoints anywhere.
  Each adapter is a pure parser plus a fetch, so a rate-limited or blocked
  source degrades into a status chip instead of breaking the search.
- **Rule-based relevance scoring, not an ML classifier.** Life events have
  strong lexical signatures ("we just closed on our first house", "lost my
  dad"). Regex rules with first-person and noise signals are free, instant,
  deterministic and reviewable line by line — which matters more here than a
  few points of recall. Every lead shows its score and the LLM is saved for
  the genuinely hard problem: writing an empathetic message.
- **LLM with a template fallback.** Drafts come from an LLM via the Vercel
  AI SDK when a key is configured (provider swappable by env var), and from
  hand-written templates otherwise. The templates encode the same ethics
  rules as the system prompt: transparency about Amanet, no pressure, one
  soft offer, and — for bereavement — condolences only, no product mention.
- **No send path, by construction.** The review workflow is
  `new → drafted → approved / dismissed` with an editable draft,
  copy-to-clipboard and a link to the original post. "Approved" only ever
  means "a human may copy this and send it manually".
- **libSQL/SQLite for persistence.** Zero-config file locally, Turso on
  Vercel with one env var, plain SQL I can explain in the walkthrough.

## What I'd build next with another month

- **Better recall**: an embedding- or LLM-based second-pass classifier over
  the rule-based pre-filter, evaluated against a small labelled set of posts.
- **More sources**: Reddit first — it was left out of this version because
  API key access was not granted, and it would be added only through the
  official OAuth Data API, never unauthenticated `.json` scraping. Then
  RSS/Atom of niche forums, Lemmy, YouTube comments — wherever official APIs
  allow it — plus per-source rate-limit budgets and caching.
- **Team workflow**: assignment of leads to teammates, audit log of who
  approved what, duplicate-person detection across platforms, and outcome
  tracking (replied / converted) to learn which drafts actually start
  conversations.
- **Compliance hardening**: per-platform outreach rules (where replying is
  even appropriate), configurable retention/deletion of stored posts, and an
  opt-out list of authors who should never be contacted again.

## Where AI helped, and where it got things wrong

**[PERSONAL — fill in: your honest experience using AI tools on this task.
Suggested points based on how this repo was actually built, keep what's true
for you:]**

- Helped: scaffolding the adapter pattern and Next.js App Router boilerplate,
  drafting the relevance regexes and test cases, and writing the first pass
  of the empathetic templates quickly.
- Got it wrong: **[PERSONAL — e.g. the AI used a `dynamic = "force-dynamic"`
  route config that this Next.js version (Cache Components) rejects at build
  time, which needed `await connection()` instead.]**
- **[PERSONAL — anything else: what you rewrote by hand, what you verified
  manually, what you learned.]**
