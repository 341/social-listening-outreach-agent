import { describe, expect, it } from "vitest";
import hackernewsFixture from "./fixtures/hackernews.json";
import { parseHackerNews } from "./hackernews";
import { stripHtml } from "./http";

/** hackernews.json is a captured real API response. */

describe("parseHackerNews", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const posts = parseHackerNews(hackernewsFixture as any);

  it("maps hits to RawPost with HN item and user links", () => {
    expect(posts.length).toBeGreaterThan(0);
    const post = posts[0];
    expect(post.source).toBe("hackernews");
    expect(post.url).toMatch(/^https:\/\/news\.ycombinator\.com\/item\?id=\d+$/);
    expect(post.authorUrl).toContain("news.ycombinator.com/user?id=");
    expect(post.text.length).toBeGreaterThan(0);
    expect(new Date(post.postedAt).getTime()).not.toBeNaN();
  });

  it("uses the story title as text for story hits", () => {
    const story = posts.find((p) => p.sourcePostId === "19162382");
    expect(story?.text).toContain("I Bought a House");
  });
});

describe("stripHtml", () => {
  it("removes tags, decodes entities, and keeps paragraph breaks", () => {
    expect(stripHtml("<p>Hello &amp; welcome</p><p>It&#39;s me</p>")).toBe(
      "Hello & welcome\n\nIt's me",
    );
    expect(stripHtml("line one<br/>line two")).toBe("line one\nline two");
  });
});
