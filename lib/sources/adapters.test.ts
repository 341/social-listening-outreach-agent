import { describe, expect, it } from "vitest";
import blueskyFixture from "./fixtures/bluesky.json";
import hackernewsFixture from "./fixtures/hackernews.json";
import mastodonFixture from "./fixtures/mastodon.json";
import { blueskyPostUrl, parseBluesky } from "./bluesky";
import { parseHackerNews } from "./hackernews";
import { keywordToHashtag, parseMastodon } from "./mastodon";
import { stripHtml } from "./http";

/**
 * hackernews.json and mastodon.json are captured real API responses;
 * bluesky.json follows the documented response schema.
 */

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

describe("parseMastodon", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const posts = parseMastodon(mastodonFixture as any);

  it("maps statuses to RawPost and strips HTML from content", () => {
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) {
      expect(post.source).toBe("mastodon");
      expect(post.text).not.toMatch(/<[a-z][^>]*>/i);
      expect(post.url).toMatch(/^https?:\/\//);
      expect(post.sourcePostId).toMatch(/^https?:\/\//); // federated URI
    }
  });

  it("converts keywords to hashtags", () => {
    expect(keywordToHashtag("new baby")).toBe("newbaby");
    expect(keywordToHashtag("#FirstHome")).toBe("firsthome");
    expect(keywordToHashtag("lost my dad")).toBe("lostmydad");
  });
});

describe("parseBluesky", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const posts = parseBluesky(blueskyFixture as any);

  it("maps posts and builds bsky.app URLs from AT URIs", () => {
    expect(posts).toHaveLength(1); // empty-text post dropped
    const post = posts[0];
    expect(post.author).toBe("Jamie R.");
    expect(post.url).toBe(
      "https://bsky.app/profile/newparent.bsky.social/post/3kxyzexample1",
    );
    expect(post.authorUrl).toBe("https://bsky.app/profile/newparent.bsky.social");
  });

  it("builds post URLs from AT URIs", () => {
    expect(blueskyPostUrl("at://did:plc:x/app.bsky.feed.post/abc", "me.bsky.social")).toBe(
      "https://bsky.app/profile/me.bsky.social/post/abc",
    );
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
