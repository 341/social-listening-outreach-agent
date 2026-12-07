import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Social Listening Outreach Agent",
  description:
    "Find people publicly discussing life events and draft thoughtful, human-reviewed outreach. Nothing is ever sent automatically.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
            <Link href="/" className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-semibold text-white">
                A
              </span>
              <span>
                <span className="block text-sm font-semibold leading-tight text-zinc-900">
                  Social Listening Outreach Agent
                </span>
                <span className="block text-xs leading-tight text-zinc-500">
                  Amanet · People &amp; Possibility
                </span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium">
              <Link
                href="/"
                className="rounded-lg px-3 py-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
              >
                Search
              </Link>
              <Link
                href="/leads"
                className="rounded-lg px-3 py-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
              >
                Review inbox
              </Link>
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="mx-auto w-full max-w-5xl px-6 py-4 text-xs text-zinc-500">
            Public data only · A human reviews every message · Nothing is sent
            automatically by this tool.
          </div>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
