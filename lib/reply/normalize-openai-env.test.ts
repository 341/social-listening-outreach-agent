import { afterEach, describe, expect, it, vi } from "vitest";

describe("normalize-openai-env", () => {
  const originalBaseUrl = process.env.OPENAI_BASE_URL;

  afterEach(() => {
    if (originalBaseUrl === undefined) delete process.env.OPENAI_BASE_URL;
    else process.env.OPENAI_BASE_URL = originalBaseUrl;
    vi.resetModules();
  });

  it("drops a blank OPENAI_BASE_URL before the AI SDK is imported", async () => {
    vi.resetModules();
    process.env.OPENAI_BASE_URL = "";
    await expect(import("./index")).resolves.toHaveProperty("suggestReply");
    expect(process.env.OPENAI_BASE_URL).toBeUndefined();
  });

  it("keeps a configured OPENAI_BASE_URL", async () => {
    vi.resetModules();
    process.env.OPENAI_BASE_URL = "https://example.test/v1";
    await import("./normalize-openai-env");
    expect(process.env.OPENAI_BASE_URL).toBe("https://example.test/v1");
  });
});
