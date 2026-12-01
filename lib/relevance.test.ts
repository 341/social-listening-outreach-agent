import { describe, expect, it } from "vitest";
import { DEFAULT_THRESHOLD, isRelevant, scoreRelevance } from "./relevance";

describe("scoreRelevance", () => {
  it("classifies a first-hand new-baby post with a high score", () => {
    const result = scoreRelevance(
      "We just welcomed our baby girl last week. I have no idea how people function on this little sleep, but honestly it's the best thing that has ever happened to us.",
    );
    expect(result.event).toBe("new_baby");
    expect(result.score).toBeGreaterThanOrEqual(0.6);
    expect(result.signals).toContain("first-person voice");
  });

  it("classifies a first-home purchase", () => {
    const result = scoreRelevance(
      "After two years of saving we finally closed on our first house today. Signing the mortgage papers was terrifying but we got the keys!",
    );
    expect(result.event).toBe("home_purchase");
    expect(result.score).toBeGreaterThanOrEqual(0.6);
  });

  it("classifies bereavement", () => {
    const result = scoreRelevance(
      "Lost my dad two weeks ago. Still doesn't feel real. He handled everything for our family and now I'm trying to figure out all the paperwork while grieving.",
    );
    expect(result.event).toBe("bereavement");
    expect(result.score).toBeGreaterThanOrEqual(0.6);
  });

  it("classifies a new business", () => {
    const result = scoreRelevance(
      "I finally quit my job to start my own business. Registered the LLC yesterday — equal parts excited and terrified about being fully responsible for my own income now.",
    );
    expect(result.event).toBe("new_business");
    expect(result.score).toBeGreaterThanOrEqual(0.6);
  });

  it("gives a weak topic match a lower score than a first-hand account", () => {
    const weak = scoreRelevance("Interesting article about mortgage rates this year.");
    const strong = scoreRelevance("We just bought our first house and I'm so happy.");
    expect(weak.event).toBe("home_purchase");
    expect(weak.score).toBeLessThan(strong.score);
  });

  it("penalises marketing noise below the keep threshold", () => {
    const result = scoreRelevance(
      "New baby on the way? Buy now and get 20% off our premium stroller bundle — limited time sale ends Friday! Link in bio.",
    );
    expect(result.score).toBeLessThan(DEFAULT_THRESHOLD);
    expect(result.signals.join(",")).toContain("noise");
  });

  it("penalises insurance-industry posts (we want customers, not competitors)", () => {
    const result = scoreRelevance(
      "Top tips for closing more life insurance sales this quarter. We are hiring agents, apply now.",
    );
    expect(result.score).toBeLessThan(DEFAULT_THRESHOLD);
  });

  it("returns event 'other' with a low score for unrelated text", () => {
    const result = scoreRelevance("The compiler emits really odd bytecode here.");
    expect(result.event).toBe("other");
    expect(result.score).toBeLessThan(DEFAULT_THRESHOLD);
  });

  it("clamps the score between 0 and 1", () => {
    const spammy = scoreRelevance("Buy now! Limited time! Discount! For sale! Apply now!");
    expect(spammy.score).toBe(0);
  });
});

describe("isRelevant", () => {
  it("keeps genuine posts and drops noise with the default threshold", () => {
    expect(isRelevant("I just had a baby boy and I'm rethinking our family finances.")).toBe(true);
    expect(isRelevant("Weekly newsletter: subscribe for links.")).toBe(false);
  });

  it("respects a custom threshold", () => {
    const text = "Thinking about mortgages lately.";
    expect(isRelevant(text, { threshold: 0.9 })).toBe(false);
  });
});
