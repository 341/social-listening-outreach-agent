import { InboxClient } from "@/components/InboxClient";

export const metadata = { title: "Review inbox · Social Listening Outreach Agent" };

export default function LeadsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Review inbox</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
        Every lead found by your searches, with its draft message. Review,
        edit, approve or dismiss — then copy the message and send it yourself
        from the original platform. This tool never sends anything.
      </p>
      <div className="mt-8">
        <InboxClient />
      </div>
    </main>
  );
}
