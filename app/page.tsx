import { SearchClient, type SourceOption } from "@/components/SearchClient";
import { llmConfigured } from "@/lib/reply";
import { SOURCE_ADAPTERS } from "@/lib/sources";
import { connection } from "next/server";

// This page renders at request time (see connection() below); allow it to
// block instead of requiring a Suspense placeholder.
export const instant = false;

export default async function HomePage() {
  // Source availability and LLM configuration depend on env vars, so defer
  // rendering to request time (env changes take effect without a rebuild).
  await connection();
  // Adapter availability is resolved on the server (it depends on env vars)
  // and passed to the client as plain props.
  const sources: SourceOption[] = SOURCE_ADAPTERS.map((adapter) => ({
    id: adapter.id,
    label: adapter.label,
    description: adapter.description,
    enabled: adapter.enabled(),
    disabledReason: adapter.disabledReason,
  }));

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
        Find people at life&apos;s big moments
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
        Search public posts for life events — a new baby, a first home, a loss,
        a new business — and draft a thoughtful, personal message for each
        person. Every draft is reviewed and sent by a human, never by this
        tool.
      </p>
      <div className="mt-8">
        <SearchClient sources={sources} llmConfigured={llmConfigured()} />
      </div>
    </main>
  );
}
