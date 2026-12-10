import { and, count, eq, isNotNull } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { debriefs, feedback, sessions } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import { getSuggestionsForSession } from "@/lib/suggestions";
import { recordHomeVisit } from "@/lib/visits";
import { AnythingElseForm } from "./anything-else-form";
import { RefreshPlanButton } from "./refresh-plan-button";
import { ReminderCard } from "./reminder-card";

export const metadata = {
  title: "My Home | Home Memory",
};

async function HomeContent() {
  const sessionId = await getSessionId();

  if (!sessionId) {
    redirect("/start");
  }

  const [saved] = await db
    .select({ total: count() })
    .from(debriefs)
    .where(
      and(eq(debriefs.sessionId, sessionId), isNotNull(debriefs.savedAt)),
    );

  if (!saved || saved.total === 0) {
    redirect("/start");
  }

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!session) {
    redirect("/start");
  }

  await recordHomeVisit(sessionId);

  const reminders = await getSuggestionsForSession(sessionId);

  const answeredRows = await db
    .select({ suggestionId: feedback.suggestionId })
    .from(feedback)
    .where(
      and(
        eq(feedback.sessionId, sessionId),
        eq(feedback.kind, "would_act"),
      ),
    );

  const answeredIds = new Set(
    answeredRows
      .map((row) => row.suggestionId)
      .filter((value): value is string => typeof value === "string"),
  );

  return (
    <>
      <section className="w-full max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
            Your next 90 days
          </h2>
          <RefreshPlanButton />
        </div>

        {reminders.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            Your plan isn&apos;t ready yet. Try Refresh my plan, or add a note
            below.
          </p>
        ) : (
          <ul className="mt-4 flex w-full flex-col gap-4">
            {reminders.map((reminder) => (
              <ReminderCard
                key={reminder.id}
                reminder={{
                  id: reminder.id,
                  category: reminder.category,
                  title: reminder.title,
                  dueText: reminder.dueText,
                  confidence: reminder.confidence,
                  reasonQuote: reminder.reasonQuote,
                  readyBrief: reminder.readyBrief,
                  guidanceNote: reminder.guidanceNote,
                  status: reminder.status,
                  snoozedUntil: reminder.snoozedUntil?.toISOString() ?? null,
                  answered: answeredIds.has(reminder.id),
                }}
              />
            ))}
          </ul>
        )}
      </section>

      <div className="w-full max-w-2xl">
        <AnythingElseForm initial={session.anythingElse ?? ""} />
      </div>
    </>
  );
}

export default function MyHomePage() {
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
          My Home
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Your plan and everything you&apos;ve noted about home.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            href="/start"
            className="flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
          >
            Rate another job
          </Link>
          <Link
            href="/reminders"
            className="text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
          >
            My reminders
          </Link>
          <Link
            href="/wrong"
            className="text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
          >
            Something&apos;s wrong
          </Link>
        </div>
      </div>

      <div className="mt-8 flex w-full flex-col items-center gap-6">
        <Suspense
          fallback={<p className="text-sm text-zinc-500">Loading…</p>}
        >
          <HomeContent />
        </Suspense>
      </div>

      <p className="mt-12 max-w-xl text-center text-xs text-zinc-500 dark:text-zinc-400">
        This is a prototype. It does not book services or contact anyone.
      </p>
    </main>
  );
}
