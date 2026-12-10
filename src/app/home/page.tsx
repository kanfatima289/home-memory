import { and, count, eq, inArray, isNotNull } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { debriefs, feedback, sessions } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import {
  getCustomerRemindersForSession,
  getSuggestionsForSession,
  getTodoItemsForSession,
} from "@/lib/suggestions";
import { recordHomeVisit } from "@/lib/visits";
import { getSiteUrl } from "@/lib/site-url";
import { PlanNoticeBanner, type PlanNotice } from "./plan-notice-banner";
import { RefreshPlanButton } from "./refresh-plan-button";
import { ReminderCard } from "./reminder-card";
import { TodoCard } from "./todo-card";
import { TodoForm } from "./todo-form";

export const metadata = {
  title: "My Home | Home Memory",
};

async function HomeContent({
  searchParams,
}: Pick<PageProps<"/home">, "searchParams">) {
  const { plan } = await searchParams;
  const planNotice: PlanNotice | null =
    plan === "ready" || plan === "failed" ? plan : null;

  const sessionId = await getSessionId();

  const session = sessionId
    ? (
        await db
          .select()
          .from(sessions)
          .where(eq(sessions.id, sessionId))
          .limit(1)
      )[0]
    : undefined;

  let hasSavedDebrief = false;

  if (sessionId && session) {
    const [saved] = await db
      .select({ total: count() })
      .from(debriefs)
      .where(
        and(eq(debriefs.sessionId, sessionId), isNotNull(debriefs.savedAt)),
      );

    hasSavedDebrief = (saved?.total ?? 0) > 0;

    await recordHomeVisit(sessionId);
  }

  const siteUrl = await getSiteUrl();

  // Without a session row there is nothing saved yet, so every list is empty
  // and the page still shows the to-do form and the tab bar.
  const reminders = session ? await getSuggestionsForSession(session.id) : [];
  const customerReminders = session
    ? await getCustomerRemindersForSession(session.id)
    : [];
  const todoItems = session ? await getTodoItemsForSession(session.id) : [];

  const answeredRows = session
    ? await db
        .select({ suggestionId: feedback.suggestionId })
        .from(feedback)
        .where(
          and(
            eq(feedback.sessionId, session.id),
            eq(feedback.kind, "would_act"),
          ),
        )
    : [];

  const answeredIds = new Set(
    answeredRows
      .map((row) => row.suggestionId)
      .filter((value): value is string => typeof value === "string"),
  );

  const visibleSuggestionIds = [
    ...reminders,
    ...customerReminders,
    ...todoItems,
  ].map((item) => item.id);

  const helpfulRows =
    session && visibleSuggestionIds.length > 0
      ? await db
          .select({
            suggestionId: feedback.suggestionId,
            value: feedback.value,
          })
          .from(feedback)
          .where(
            and(
              eq(feedback.sessionId, session.id),
              eq(feedback.kind, "ai_helpful"),
              inArray(feedback.suggestionId, visibleSuggestionIds),
            ),
          )
      : [];

  const helpfulById = new Map<string, "up" | "down">();

  for (const row of helpfulRows) {
    if (row.suggestionId && (row.value === "up" || row.value === "down")) {
      helpfulById.set(row.suggestionId, row.value);
    }
  }

  return (
    <>
      {planNotice ? (
        <section className="w-full max-w-2xl">
          <PlanNoticeBanner status={planNotice} />
        </section>
      ) : null}

      <section className="w-full max-w-2xl">
        <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
          Your next 90 days
        </h2>

        {!hasSavedDebrief ? (
          <div className="mt-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your plan appears after you rate a job you were happy with.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link
                href="/start"
                className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
              >
                Rate a job
              </Link>
              <Link
                href="/wrong"
                className="text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
              >
                Something&apos;s wrong at home? →
              </Link>
            </div>
          </div>
        ) : reminders.length === 0 ? (
          <div className="mt-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your plan isn&apos;t ready yet.
            </p>
            {planNotice === "failed" ? null : (
              <div className="mt-2">
                <RefreshPlanButton />
              </div>
            )}
          </div>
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
                  source: reminder.source,
                  quoteMatch: reminder.quoteMatch,
                  helpful: helpfulById.get(reminder.id) ?? null,
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {customerReminders.length > 0 ? (
        <section className="w-full max-w-2xl">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
            Reminders you set
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            These don&apos;t use the 3 plan slots.
          </p>
          <ul className="mt-4 flex w-full flex-col gap-4">
            {customerReminders.map((reminder) => (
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
                  source: reminder.source,
                  quoteMatch: reminder.quoteMatch,
                  helpful: helpfulById.get(reminder.id) ?? null,
                }}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="w-full max-w-2xl">
        <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
          Your home to-do list
        </h2>
        <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
          <TodoForm />
        </div>

        {todoItems.length > 0 ? (
          <>
            <h3 className="mt-8 text-lg font-semibold text-black dark:text-zinc-50">
              Your to-do list
            </h3>
            <ul className="mt-4 flex w-full flex-col gap-4">
              {todoItems.map((item) => (
                <TodoCard
                  key={item.id}
                  siteUrl={siteUrl}
                  item={{
                    id: item.id,
                    kind: item.todoKind ?? "unsupported",
                    category: item.category,
                    dueText: item.dueText,
                    dueInDays: item.dueInDays,
                    confidence: item.confidence,
                    reasonQuote: item.reasonQuote,
                    readyBrief: item.readyBrief,
                    guidanceNote: item.guidanceNote,
                    status: item.status,
                    dueAtIso: item.dueAt?.toISOString() ?? null,
                    quoteMatch: item.quoteMatch,
                    helpful: helpfulById.get(item.id) ?? null,
                  }}
                />
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section className="w-full max-w-2xl pb-2">
        <Link
          href="/start"
          className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Add another job
        </Link>
      </section>
    </>
  );
}

export default function MyHomePage(props: PageProps<"/home">) {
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
      </div>

      <div className="mt-8 flex w-full flex-col items-center gap-6">
        <Suspense
          fallback={<p className="text-sm text-zinc-500">Loading…</p>}
        >
          <HomeContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
