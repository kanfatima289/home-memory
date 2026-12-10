import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { previewResponses, suggestions } from "@/db/schema";
import { addDays, formatHumanDate } from "@/lib/ics";
import { previewReturnPath } from "@/lib/preview";
import { getSessionId } from "@/lib/session";
import { PreviewQuestions } from "./preview-questions";

export const metadata = {
  title: "Preview your reminder | Home Memory",
};

function formatCalendarDate(
  dueAt: Date | null,
  createdAt: Date,
  dueInDays: number,
): string {
  if (dueAt) {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(dueAt);
  }

  return formatHumanDate(addDays(createdAt, dueInDays));
}

function MissingPreview() {
  return (
    <div className="mt-6">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        We couldn&apos;t find that reminder. Save a reminder first, then try
        again.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/reminders"
          className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
        >
          Go to Reminders
        </Link>
        <Link
          href="/home"
          className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Go to My plan
        </Link>
      </div>
    </div>
  );
}

function MockCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
        {title}
      </h2>
      <div className="mt-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        {children}
      </div>
    </section>
  );
}

async function PreviewContent({
  searchParams,
}: Pick<PageProps<"/preview">, "searchParams">) {
  const { reminder: reminderParam, from } = await searchParams;
  const reminderId = typeof reminderParam === "string" ? reminderParam : null;
  const returnTo = previewReturnPath(typeof from === "string" ? from : null);
  const sessionId = await getSessionId();

  if (!sessionId || !reminderId) {
    return <MissingPreview />;
  }

  let reminder: typeof suggestions.$inferSelect | undefined;

  try {
    [reminder] = await db
      .select()
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, reminderId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);
  } catch (error) {
    // Log the real reason without any customer text or secrets.
    console.error("[preview] failed to load", error);
    return <MissingPreview />;
  }

  if (!reminder) {
    return <MissingPreview />;
  }

  // The page itself marks the preview as seen, so a failed redirect or a page
  // that never loads does not use up the customer's one-time preview.
  try {
    await db
      .insert(previewResponses)
      .values({ sessionId, suggestionId: reminder.id })
      .onConflictDoNothing();
  } catch (error) {
    console.error("[preview] could not record that the preview was seen", error);
  }

  const daysLeft = Math.max(0, reminder.dueInDays);

  const calendarTitle =
    reminder.source === "wrong" || reminder.source === "todo"
      ? `Book a ${reminder.category} service`
      : reminder.title;

  const calendarDate = formatCalendarDate(
    reminder.dueAt,
    reminder.createdAt,
    reminder.dueInDays,
  );

  return (
    <div className="mt-6 flex flex-col gap-6">
      <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        This is a mock-up. Nothing will be sent to you.
      </p>

      <MockCard title="Notification">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-900 dark:text-zinc-100">
            Your note: &quot;{reminder.reasonQuote}&quot;. {reminder.title} is
            due {reminder.dueText}. See what a proper job covers →
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span className="rounded-full border border-zinc-300 px-3 py-1 dark:border-zinc-600">
              See it
            </span>
            <span className="rounded-full border border-zinc-300 px-3 py-1 dark:border-zinc-600">
              Later
            </span>
            <span className="rounded-full border border-zinc-300 px-3 py-1 dark:border-zinc-600">
              Not needed
            </span>
          </div>
        </div>
      </MockCard>

      <MockCard title="Widget">
        <div className="w-full max-w-56 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            Next up
          </p>
          <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {reminder.title}
          </p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            {daysLeft} {daysLeft === 1 ? "day" : "days"} left
          </p>
        </div>
      </MockCard>

      <MockCard title="Calendar entry">
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {calendarTitle}
        </p>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          {calendarDate}
        </p>
      </MockCard>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        You&apos;d get at most one reminder a month, and you can turn them off
        any time.
      </p>

      <PreviewQuestions suggestionId={reminder.id} returnTo={returnTo} />
    </div>
  );
}

export default function PreviewPage(props: PageProps<"/preview">) {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          Preview your reminder
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          A mock-up of how a reminder could reach you. Nothing is sent, and no
          permission is asked for.
        </p>
        <Suspense
          fallback={<p className="mt-6 text-sm text-zinc-500">Loading…</p>}
        >
          <PreviewContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
