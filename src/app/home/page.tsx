import { and, count, eq, inArray, isNotNull, ne, or } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { debriefs, feedback, sessions, suggestions } from "@/db/schema";
import { getSessionId } from "@/lib/session";
import {
  getCustomerRemindersForSession,
  getSuggestionsForSession,
  getTodoItemsForSession,
} from "@/lib/suggestions";
import { recordHomeVisit } from "@/lib/visits";
import { getSiteUrl } from "@/lib/site-url";
import { RefreshPlanButton } from "./refresh-plan-button";
import { ReminderCard } from "./reminder-card";
import { TodoCard } from "./todo-card";
import { TodoForm } from "./todo-form";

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

  // A customer who set a reminder or keeps a to-do item can open My Home even
  // without a saved debrief, so their things are never invisible.
  const [customerSaved] = await db
    .select({ total: count() })
    .from(suggestions)
    .where(
      and(
        eq(suggestions.sessionId, sessionId),
        or(
          and(
            ne(suggestions.source, "plan"),
            inArray(suggestions.status, ["saved", "snoozed"]),
          ),
          and(
            eq(suggestions.source, "todo"),
            inArray(suggestions.status, ["shown", "saved", "snoozed"]),
          ),
        ),
      ),
    );

  if ((!saved || saved.total === 0) && (!customerSaved || customerSaved.total === 0)) {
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

  const siteUrl = await getSiteUrl();

  const reminders = await getSuggestionsForSession(sessionId);
  const customerReminders = await getCustomerRemindersForSession(sessionId);
  const todoItems = await getTodoItemsForSession(sessionId);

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

  const visibleSuggestionIds = [
    ...reminders,
    ...customerReminders,
    ...todoItems,
  ].map((item) => item.id);

  const helpfulRows =
    visibleSuggestionIds.length > 0
      ? await db
          .select({
            suggestionId: feedback.suggestionId,
            value: feedback.value,
          })
          .from(feedback)
          .where(
            and(
              eq(feedback.sessionId, sessionId),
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
      <section className="w-full max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
            Your next 90 days
          </h2>
          <RefreshPlanButton />
        </div>

        {reminders.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            Your plan isn&apos;t ready yet. Try Refresh my plan.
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
    </main>
  );
}
