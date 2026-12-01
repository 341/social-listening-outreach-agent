# Social Listening Outreach Agent

A take-home project for Amanet (life insurance): enter a few keywords or
hashtags, find people **publicly** discussing life events — a new baby, a
first home, a bereavement, a new business, a marriage — and get a thoughtful,
non-salesy reply draft for each person.

**A human reviews everything. This tool has no send functionality at all** —
you edit, approve, copy the message, and send it yourself from the original
platform.

## What it does

1. **Input** — you enter keywords or hashtags (e.g. `new baby, first home` or
   `#newbaby`).
2. **Find** — pluggable adapters query the official public APIs of Hacker
   News, Mastodon and Bluesky, collecting who said what, where, and when,
   with a link back to the original post.
3. **Filter** — a transparent rule-based classifier scores every post for
   life-event relevance (first-person voice, event-specific phrases) and
   drops noise (news, marketing, listings, industry posts).
4. **Suggest** — for each lead, the app drafts an empathetic, transparent,
   never-pushy reply: via an LLM (Vercel AI SDK) when `OPENAI_API_KEY` is
   set, otherwise via built-in templates, so the demo works with no keys.
   Bereavement drafts never mention any product.
5. **Review** — a review inbox with the workflow `new → drafted → approved /
   dismissed`: edit the draft, approve it, copy it to the clipboard, open the
   original post, and send it yourself. Nothing is ever sent automatically.

## Architecture

```
app/
  page.tsx                  Search page (server shell + client form)
  leads/page.tsx            Review inbox
  api/search/route.ts       POST: run a search across sources
  api/leads/route.ts        GET: list leads by status
  api/leads/[id]/route.ts   PATCH: edit draft / approve / dismiss
  api/leads/[id]/suggest/   POST: generate a reply draft (never sends)
components/                 SearchClient, InboxClient, LeadCard, badges
lib/
  sources/                  One adapter per platform + shared HTTP helper
    hackernews.ts           Official Algolia API (stories + comments)
    mastodon.ts             Public hashtag timelines (official API)
    bluesky.ts              Official public AppView search API
  relevance.ts              Rule-based life-event classifier
  search.ts                 Orchestrator: fan out, score, filter, persist
  reply/                    LLM (AI SDK) + template fallback generators
  db.ts                     libSQL: searches + leads (statuses, drafts)
```

Design notes:

- **Adapters are isolated.** Each platform is one file exposing a pure
  `parse*` function (unit-tested against fixtures) and a `search` function.
  A failing or rate-limited API surfaces as a per-source status chip in the
  UI; it never breaks the whole search.
- **Relevance is rule-based on purpose.** The rules are deterministic, free,
  fast, and reviewable line by line; the LLM is reserved for the genuinely
  hard part (writing an empathetic message). Every lead shows its score.
- **De-duplication.** A post found by two searches is stored once and keeps
  its review status.
- **No send path.** There is no code that posts, DMs, or emails anyone —
  by design, not just by configuration.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000 — works with zero configuration
npm test             # Vitest: relevance rules, adapter parsers, reply templates
npm run lint
npm run build
```

Local persistence is a SQLite file (`local.db`, git-ignored). No env vars are
required; see `.env.example` for the optional ones.

## Environment variables

All optional — the app works end to end with none set.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Enables LLM reply drafts via the Vercel AI SDK. Without it, template drafts are used. |
| `OPENAI_MODEL` | Model name (default `gpt-4o-mini`). |
| `OPENAI_BASE_URL` | Point at any OpenAI-compatible endpoint. |
| `TURSO_DATABASE_URL` | Turso/libSQL URL for durable storage on Vercel. |
| `TURSO_AUTH_TOKEN` | Auth token for the Turso database. |
| `MASTODON_INSTANCE` | Mastodon instance to search (default `https://mastodon.social`). |

## Deploy to Vercel

Zero code changes needed:

1. Push the repo to GitHub and import it in Vercel (framework preset:
   Next.js; defaults are fine).
2. Deploy. The demo works immediately: Hacker News + Mastodon + Bluesky,
   template reply drafts, ephemeral `/tmp` SQLite storage.
3. Recommended for a real demo:
   - add `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (free tier at
     [turso.tech](https://turso.tech): `turso db create`, `turso db show
     --url`, `turso db tokens create`) so leads and statuses survive
     serverless recycling;
   - add `OPENAI_API_KEY` for LLM-generated drafts.

## Data sources & platform terms

Only public data via official APIs. No HTML scraping, no headless browsers,
no unofficial endpoints, no login-walled or private data. Every request sends
a descriptive `User-Agent` identifying the app, each source is rate-limited
by design (sequential keyword queries, small page sizes), only the fields
needed for review are stored (author, text, link, date), and every lead links
back to the original post and author profile.

| Source | Official API used | Terms / policy | How we comply |
| --- | --- | --- | --- |
| Hacker News | [Algolia HN Search API](https://hn.algolia.com/api) | [API docs & usage policy](https://hn.algolia.com/api) | Public, keyless API provided for this purpose; small result pages; descriptive UA. |
| Mastodon | [Public tag timelines](https://docs.joinmastodon.org/methods/timelines/#tag) | [mastodon.social terms](https://mastodon.social/terms), [API docs](https://docs.joinmastodon.org/) | Only `visibility: public` statuses from the public timeline endpoint; instance configurable; links back to the origin instance. |
| Bluesky | [`app.bsky.feed.searchPosts` (public AppView)](https://docs.bsky.app/docs/api/app-bsky-feed-search-posts) | [Bluesky API ToS](https://bsky.social/about/support/tos) | Keyless public endpoint that only returns public posts; degraded gracefully when the AppView blocks a caller (e.g. some datacenter IPs). |

Reddit is deliberately not a source in this version: its Data API requires
registered OAuth credentials, and API key access was not granted for this
project. If added later, it would be only via the official OAuth Data API —
never unauthenticated `.json` scraping.

## Ethics & compliance

- **Public data only** — everything shown is visible to any logged-out
  visitor on the source platform, fetched through that platform's official
  API.
- **Human in the loop, always** — statuses are `new / drafted / approved /
  dismissed`. "Approved" means *a human may now copy this text and send it
  manually*. There is no auto-send code path to misuse.
- **Grief is handled differently** — bereavement leads are visually flagged,
  and both the LLM prompt and the fallback template are condolence-first and
  product-free for those posts.
- **Transparency over stealth** — every draft discloses that the sender
  works at a life-insurance company, never references anything beyond the
  public post, and explicitly says "no pressure / feel free to ignore".
- **Data minimisation** — only the post text, author handle, link and date
  are stored, with a link back to the original source.

## Decisions & tradeoffs

- **Rule-based relevance instead of LLM classification** — free, instant,
  deterministic, explainable in review; the tradeoff is recall on unusual
  phrasings. Scores are shown so a human can judge borderline cases.
- **libSQL/SQLite instead of Postgres** — zero local setup, one env var for
  production (Turso), plain SQL that is easy to walk through. Tradeoff:
  without Turso, Vercel storage is ephemeral.
- **Three adapters, one interface** — fewer, more reliable sources beat many
  flaky ones; adding a platform is one file + one registry entry.
- **Templates as a first-class fallback** — the demo must work with zero
  keys; the LLM improves personalisation but is never load-bearing.

See [docs/WRITEUP.md](docs/WRITEUP.md) for the one-page write-up.
