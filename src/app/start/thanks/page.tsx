import { and, desc, eq, gte, isNotNull, lte } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { debriefs, lowRatingFeedback } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import { ThanksForm } from "./thanks-form";

export const metadata = {
  title: "Thanks for telling us | Home Memory",
};

function NoJob() {
  return (
    <div className="mt-6">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        We couldn&apos;t find a recent rating to add to.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <Link
          href="/start"
          className="flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-base font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
        >
          Rate a job
        </Link>
        <Link
          href="/home"
          className="flex h-12 items-center justify-center rounded-full border border-zinc-300 px-6 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Go to My plan
        </Link>
      </div>
    </div>
  );
}

// The questions belong to the most recent job this session rated 1-3 stars.
// An existing answer means the customer already saved, so we confirm instead.
async function ThanksContent() {
  const sessionId = await getSessionId();

  if (!sessionId) {
    return <NoJob />;
  }

  const [job] = await db
    .select({ id: debriefs.id })
    .from(debriefs)
    .where(
      and(
        eq(debriefs.sessionId, sessionId),
        isNotNull(debriefs.rating),
        gte(debriefs.rating, 1),
        lte(debriefs.rating, 3),
      ),
    )
    .orderBy(desc(debriefs.createdAt))
    .limit(1);

  if (!job) {
    return <NoJob />;
  }

  const [existing] = await db
    .select({ id: lowRatingFeedback.id })
    .from(lowRatingFeedback)
    .where(eq(lowRatingFeedback.debriefId, job.id))
    .limit(1);

  return <ThanksForm debriefId={job.id} alreadySaved={Boolean(existing)} />;
}

export default function ThanksPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          Thanks for telling us
        </h1>
        <Suspense fallback={<p className="mt-6 text-sm text-zinc-500">Loading…</p>}>
          <ThanksContent />
        </Suspense>
      </div>
    </main>
  );
}
