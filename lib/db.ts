import { createClient, type Client, type Row } from "@libsql/client";
import type { Lead, LeadStatus, LifeEvent, RawPost, Search, SourceId } from "./types";

/**
 * Persistence via libSQL (SQLite-compatible).
 *
 * - Local dev: a SQLite file in the project directory. Zero configuration.
 * - Vercel + Turso: set TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN) for durable
 *   storage. Same client, same SQL.
 * - Vercel without Turso: falls back to /tmp — the demo works end to end but
 *   data is ephemeral (serverless instances are recycled). Documented in README.
 */

function databaseUrl(): string {
  if (process.env.TURSO_DATABASE_URL) return process.env.TURSO_DATABASE_URL;
  if (process.env.VERCEL) return "file:/tmp/social-listening.db";
  return "file:local.db";
}

// One client per server process; libSQL clients are cheap but not free.
let client: Client | null = null;
let schemaReady: Promise<void> | null = null;

function getClient(): Client {
  if (!client) {
    client = createClient({
      url: databaseUrl(),
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return client;
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getClient();
      await db.execute(`
        CREATE TABLE IF NOT EXISTS searches (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          query TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        )`);
      await db.execute(`
        CREATE TABLE IF NOT EXISTS leads (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          search_id INTEGER NOT NULL REFERENCES searches(id),
          source TEXT NOT NULL,
          source_post_id TEXT NOT NULL,
          author TEXT NOT NULL,
          author_url TEXT,
          text TEXT NOT NULL,
          url TEXT NOT NULL,
          posted_at TEXT NOT NULL,
          event TEXT NOT NULL,
          score REAL NOT NULL,
          status TEXT NOT NULL DEFAULT 'new'
            CHECK (status IN ('new','drafted','approved','dismissed')),
          draft_text TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
          UNIQUE (source, source_post_id)
        )`);
    })();
  }
  return schemaReady;
}

function rowToLead(row: Row): Lead {
  return {
    id: Number(row.id),
    searchId: Number(row.search_id),
    source: row.source as SourceId,
    sourcePostId: String(row.source_post_id),
    author: String(row.author),
    authorUrl: row.author_url === null ? null : String(row.author_url),
    text: String(row.text),
    url: String(row.url),
    postedAt: String(row.posted_at),
    event: row.event as LifeEvent,
    score: Number(row.score),
    status: row.status as LeadStatus,
    draftText: row.draft_text === null ? null : String(row.draft_text),
    createdAt: String(row.created_at),
  };
}

export async function createSearch(query: string): Promise<Search> {
  await ensureSchema();
  const result = await getClient().execute({
    sql: "INSERT INTO searches (query) VALUES (?) RETURNING id, query, created_at",
    args: [query],
  });
  const row = result.rows[0];
  return { id: Number(row.id), query: String(row.query), createdAt: String(row.created_at) };
}

export interface ScoredPost extends RawPost {
  event: LifeEvent;
  score: number;
}

/**
 * Insert scored posts as leads. A post already saved by an earlier search is
 * NOT duplicated (and keeps its review status); it is still returned so the
 * search results page shows everything that matched.
 */
export async function upsertLeads(searchId: number, posts: ScoredPost[]): Promise<Lead[]> {
  await ensureSchema();
  const db = getClient();
  const leads: Lead[] = [];
  for (const post of posts) {
    await db.execute({
      sql: `INSERT INTO leads
              (search_id, source, source_post_id, author, author_url, text, url, posted_at, event, score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (source, source_post_id) DO NOTHING`,
      args: [
        searchId,
        post.source,
        post.sourcePostId,
        post.author,
        post.authorUrl,
        post.text,
        post.url,
        post.postedAt,
        post.event,
        post.score,
      ],
    });
    const found = await db.execute({
      sql: "SELECT * FROM leads WHERE source = ? AND source_post_id = ?",
      args: [post.source, post.sourcePostId],
    });
    if (found.rows[0]) leads.push(rowToLead(found.rows[0]));
  }
  return leads.sort((a, b) => b.score - a.score);
}

export async function listLeads(status?: LeadStatus): Promise<Lead[]> {
  await ensureSchema();
  const result = status
    ? await getClient().execute({
        sql: "SELECT * FROM leads WHERE status = ? ORDER BY created_at DESC, score DESC",
        args: [status],
      })
    : await getClient().execute(
        "SELECT * FROM leads ORDER BY created_at DESC, score DESC",
      );
  return result.rows.map(rowToLead);
}

export async function getLead(id: number): Promise<Lead | null> {
  await ensureSchema();
  const result = await getClient().execute({
    sql: "SELECT * FROM leads WHERE id = ?",
    args: [id],
  });
  return result.rows[0] ? rowToLead(result.rows[0]) : null;
}

export async function updateLead(
  id: number,
  changes: { status?: LeadStatus; draftText?: string },
): Promise<Lead | null> {
  await ensureSchema();
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if (changes.status !== undefined) {
    sets.push("status = ?");
    args.push(changes.status);
  }
  if (changes.draftText !== undefined) {
    sets.push("draft_text = ?");
    args.push(changes.draftText);
  }
  if (sets.length === 0) return getLead(id);
  args.push(id);
  await getClient().execute({
    sql: `UPDATE leads SET ${sets.join(", ")} WHERE id = ?`,
    args,
  });
  return getLead(id);
}

export async function listSearches(limit = 10): Promise<Search[]> {
  await ensureSchema();
  const result = await getClient().execute({
    sql: "SELECT id, query, created_at FROM searches ORDER BY id DESC LIMIT ?",
    args: [limit],
  });
  return result.rows.map((row) => ({
    id: Number(row.id),
    query: String(row.query),
    createdAt: String(row.created_at),
  }));
}
