import { and, asc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { feedback, suggestions } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import { getSiteUrl } from "@/lib/site-url";
import { ReminderItem } from "./reminder-item";

export const metadata = {
  title: "My reminders | Home Memory",
};

function EmptyReminders() {
  return (
    <div className="mt-8 flex flex-col items-center text-center">
      <p className="text-zinc-700 dark:text-zinc-300">No reminders yet.</p>
      <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
        Choose Save as reminder on any plan item, use
        Something&apos;s wrong? to set a reminder, or use Remind me to book on
        your to-do list, to keep it here.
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
    return <EmptyReminders />;
  }

  const siteUrl = await getSiteUrl();

  const saved = await db
    .select()
    .from(suggestions)
    .where(
      and(
        eq(suggestions.sessionId, sessionId),
        eq(suggestions.status, "saved"),
        eq(suggestions.quoteMatch, true),
      ),
    )
    .orderBy(asc(suggestions.dueInDays), asc(suggestions.createdAt));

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

  const helpfulRows = await db
    .select({ suggestionId: feedback.suggestionId, value: feedback.value })
    .from(feedback)
    .where(
      and(
        eq(feedback.sessionId, sessionId),
        eq(feedback.kind, "ai_helpful"),
        inArray(
          feedback.suggestionId,
          saved.map((reminder) => reminder.id),
        ),
      ),
    );

  const helpfulById = new Map<string, "up" | "down">();

  for (const row of helpfulRows) {
    if (row.suggestionId && (row.value === "up" || row.value === "down")) {
      helpfulById.set(row.suggestionId, row.value);
    }
  }

  const groups = [
    {
      title: "From your plan",
      reminders: saved.filter((reminder) => reminder.source === "plan"),
    },
    {
      title: "From a problem you described",
      reminders: saved.filter((reminder) => reminder.source === "wrong"),
    },
    {
      title: "From your to-do list",
      reminders: saved.filter((reminder) => reminder.source === "todo"),
    },
  ].filter((group) => group.reminders.length > 0);

  return (
    <div className="mt-8 flex w-full max-w-2xl flex-col gap-6">
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            {group.title}
          </h2>
          <ul className="mt-3 flex flex-col gap-4">
            {group.reminders.map((reminder) => {
              const createdAt = reminder.createdAt;
              const savedAt = savedAtById.get(reminder.id) ?? createdAt;

              return (
                <ReminderItem
                  key={reminder.id}
                  siteUrl={siteUrl}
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
                    dueAtIso: reminder.dueAt?.toISOString() ?? null,
                    source: reminder.source,
                    quoteMatch: reminder.quoteMatch,
                    helpful: helpfulById.get(reminder.id) ?? null,
                  }}
                />
              );
            })}
          </ul>
        </section>
      ))}
    </div>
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
            Something&apos;s wrong?
          </Link>
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          My reminders
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Saved reminders for this browser. The calendar buttons only open a
          prefilled page in a new tab, or download a file. Nothing is sent
          anywhere, and we never see your calendar.
        </p>
      </div>
      <Suspense fallback={<p className="mt-8 text-sm text-zinc-500">Loading…</p>}>
        <RemindersContent />
      </Suspense>
    </main>
  );
}
