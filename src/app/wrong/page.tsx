import Link from "next/link";
import { Suspense } from "react";
import { getSiteUrl } from "@/lib/site-url";
import { ProblemForm } from "./problem-form";

export const metadata = {
  title: "Something went wrong? | Home Memory",
};

// getSiteUrl() reads request headers when no site URL is configured, so it
// must run inside Suspense. Otherwise the page cannot be prerendered.
async function WrongContent() {
  const siteUrl = await getSiteUrl();

  return <ProblemForm siteUrl={siteUrl} />;
}

export default function WrongPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-2xl">
        <Link
          href="/"
          className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          ← Home Memory
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Something went wrong?
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Tell us what&apos;s happening. We&apos;ll suggest what you can safely
          check and what a proper fix usually includes.
        </p>
      </div>

      <div className="mt-8 w-full max-w-2xl">
        <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
          <WrongContent />
        </Suspense>
      </div>
    </main>
  );
}
