import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { debriefs, sessions } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import { DebriefForm } from "./debrief-form";

export const maxDuration = 60;

export const metadata = {
  title: "Job Debrief | Home Memory",
};

async function DebriefContent() {
  const sessionId = await getSessionId();

  if (!sessionId) {
    redirect("/home");
  }

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!session || !session.lastJobWentWell) {
    redirect("/home");
  }

  const [job] = await db
    .select({
      category: debriefs.category,
      doneMonth: debriefs.doneMonth,
      rating: debriefs.rating,
    })
    .from(debriefs)
    .where(
      and(eq(debriefs.sessionId, sessionId), isNull(debriefs.savedAt)),
    )
    .orderBy(desc(debriefs.createdAt))
    .limit(1);

  if (!job) {
    redirect("/home");
  }

  return <DebriefForm job={job} />;
}

export default function DebriefPage() {  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-2xl">
        <Link
          href="/home"
          className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          ← Back
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Job Debrief
        </h1>
        <p className="mt-2 mb-8 text-zinc-600 dark:text-zinc-400">
          Tell us about the job you just rated. A few honest notes are all we need.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <DebriefContent />
      </Suspense>
    </main>
  );
}
