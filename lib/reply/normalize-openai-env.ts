/**
 * @ai-sdk/openai constructs its default provider while the package is
 * evaluated and rejects a blank OPENAI_BASE_URL. An empty value means "use
 * the default endpoint", so drop it before that package is imported.
 *
 * Read through a dynamic key so Next does not inline the build-time value.
 */
const baseUrlKey = "OPENAI_BASE_URL";
const baseUrl = process.env[baseUrlKey];

if (typeof baseUrl === "string" && baseUrl.trim() === "") {
  delete process.env[baseUrlKey];
}

export function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}
