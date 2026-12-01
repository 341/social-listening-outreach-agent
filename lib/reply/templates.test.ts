import { describe, expect, it } from "vitest";
import type { Lead } from "../types";
import { templateReply } from "./templates";

function lead(overrides: Partial<Lead>): Pick<Lead, "author" | "event" | "source"> {
  return { author: "Jamie R.", event: "new_baby", source: "bluesky", ...overrides };
}

describe("templateReply", () => {
  it("personalises with first name and platform", () => {
    const text = templateReply(lead({ author: "Jamie R.", source: "bluesky" }));
    expect(text).toContain("Hi Jamie");
    expect(text).toContain("Bluesky");
  });

  it("is transparent about who is writing", () => {
    for (const event of ["new_baby", "home_purchase", "marriage", "new_business", "other"] as const) {
      const text = templateReply(lead({ event }));
      expect(text.toLowerCase()).toContain("amanet");
      expect(text.toLowerCase()).toContain("life-insurance");
    }
  });

  it("is never pushy: no prices, urgency, or links", () => {
    for (const event of [
      "new_baby",
      "home_purchase",
      "bereavement",
      "marriage",
      "new_business",
      "other",
    ] as const) {
      const text = templateReply(lead({ event })).toLowerCase();
      expect(text).not.toMatch(/price|quote|discount|offer ends|act now|buy|sign up|http/);
      expect(text).toMatch(/no pressure|zero pressure|no agenda|no pitch|no worries/);
    }
  });

  it("handles bereavement with condolences and no product mention", () => {
    const text = templateReply(lead({ event: "bereavement", author: "sadposter" }));
    expect(text.toLowerCase()).toContain("sorry for your loss");
    expect(text.toLowerCase()).not.toContain("policy");
    expect(text.toLowerCase()).not.toContain("cover");
    expect(text.toLowerCase()).not.toContain("protect");
    expect(text.toLowerCase()).toContain("ignore this entirely");
  });

  it("produces a different draft per event type", () => {
    const a = templateReply(lead({ event: "new_baby" }));
    const b = templateReply(lead({ event: "home_purchase" }));
    expect(a).not.toBe(b);
  });

  it("copes with handle-style author names", () => {
    const text = templateReply(lead({ author: "@throwaway_newdad" }));
    expect(text).toContain("Hi throwaway_newdad");
  });
});
