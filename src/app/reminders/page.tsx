import { and, asc, eq, inArray, lte } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { feedback, suggestions } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import { ReminderItem } from "./reminder-item";

export const metadata = {
  title: "My reminders | Home Memory",
};

function EmptyReminders() {
  return (
    <div className="mt-8 flex flex-col items-center text-center">
      <p className="max-w-md text-zinc-700 dark:text-zinc-300">
        You haven&apos;t saved any reminders yet. Choose Save as reminder on any
        plan item to keep it here.
      </p>
      <Link
        href="/home"
        className="mt-4 text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
      >
        See your 90-day plan
      </Link>
    </div>
  );
}

async function RemindersContent() {
  const sessionId = await getSessionId();

  if (!sessionId) {
    redirect("/start");
  }

  const saved = await db
    .select()
    .from(suggestions)
    .where(
      and(
        eq(suggestions.sessionId, sessionId),
        eq(suggestions.status, "saved"),
        lte(suggestions.dueInDays, 90),
      ),
    )
    .orderBy(asc(suggestions.dueInDays))
    .limit(3);

  if (saved.length === 0) {
    return <EmptyReminders />;
  }

  const savedTimes = await db
    .select({
      suggestionId: feedback.suggestionId,
      createdAt: feedback.createdAt,
    })
    .from(feedback)
    .where(
      and(
        eq(feedback.sessionId, sessionId),
        eq(feedback.kind, "saved"),
        inArray(
          feedback.suggestionId,
          saved.map((reminder) => reminder.id),
        ),
      ),
    );

  const savedAtById = new Map<string, Date>();

  for (const row of savedTimes) {
    if (row.suggestionId) {
      savedAtById.set(row.suggestionId, row.createdAt);
    }
  }

  return (
    <ul className="mt-8 flex w-full max-w-2xl flex-col gap-4">
      {saved.map((reminder) => {
        const createdAt = reminder.createdAt;
        const savedAt = savedAtById.get(reminder.id) ?? createdAt;

        return (
          <ReminderItem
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
              createdAtIso: createdAt.toISOString(),
              savedAtIso: savedAt.toISOString(),
              dueInDays: reminder.dueInDays,
            }}
          />
        );
      })}
    </ul>
  );
}

export default function RemindersPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between">
          <Link
            href="/home"
            className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
          >
            ← Your plan
          </Link>
          <Link
            href="/wrong"
            className="text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
          >
            Something&apos;s wrong
          </Link>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          My reminders
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Saved reminders for this browser. Adding one to your calendar just
          downloads a file. Nothing is sent anywhere.
        </p>
      </div>
      <Suspense fallback={<p className="mt-8 text-sm text-zinc-500">Loading…</p>}>
        <RemindersContent />
      </Suspense>
      <p className="mt-12 max-w-xl text-center text-xs text-zinc-500 dark:text-zinc-400">
        This is a prototype. It does not book services or contact anyone.
      </p>
    </main>
  );
}
