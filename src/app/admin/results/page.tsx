import Link from "next/link";
import { Suspense } from "react";
import { isAdminSession } from "@/lib/admin-auth";
import { getAdminStats, type AdminStats } from "@/lib/admin-stats";
import { WOULD_ACT_OPTIONS } from "@/lib/feedback";
import { FOLLOWUP_OUTCOMES, type FollowupOutcome } from "@/lib/followup";
import { LOW_RATING_REASONS } from "@/lib/low-rating";
import {
  CHANNEL_OPTIONS,
  REACTION_OPTIONS,
  WOULD_WANT_OPTIONS,
} from "@/lib/preview";
import { signOut } from "./actions";
import { ExportButton } from "./export-button";
import { AdminLoginForm } from "./login-form";

export const metadata = {
  title: "Admin | Home Memory",
  robots: { index: false, follow: false },
};

const CHECKPOINTS = [30, 60, 90] as const;

const STATUS_LABELS: Record<string, string> = {
  shown: "Shown",
  saved: "Saved",
  snoozed: "Snoozed",
  not_needed: "Not needed",
  done: "Done",
};

const WRONG_WHEN_LABELS: Record<string, string> = {
  evening: "This evening",
  tomorrow: "Tomorrow morning",
  weekend: "This weekend",
  date: "Pick a date",
};

function percent(part: number, whole: number): string {
  if (whole <= 0) {
    return "—";
  }

  return `${Math.round((part / whole) * 100)}%`;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function MetricRow({
  label,
  count,
  percentText,
}: {
  label: string;
  count: number;
  percentText: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-zinc-100 py-2 last:border-0 dark:border-zinc-800">
      <span className="text-sm text-zinc-700 dark:text-zinc-300">{label}</span>
      <span className="shrink-0 text-sm text-zinc-900 dark:text-zinc-100">
        <span className="font-semibold">{count.toLocaleString("en-GB")}</span>
        <span className="ml-2 text-zinc-500 dark:text-zinc-400">
          {percentText}
        </span>
      </span>
    </div>
  );
}

function followupTotal(
  stats: AdminStats,
  checkpoint: number,
  outcome?: FollowupOutcome,
): number {
  return stats.followups
    .filter(
      (row) =>
        row.checkpoint === checkpoint &&
        (outcome === undefined || row.outcome === outcome),
    )
    .reduce((sum, row) => sum + row.total, 0);
}

function Dashboard({ stats }: { stats: AdminStats }) {
  const wouldActTotal = stats.wouldAct.reduce(
    (sum, row) => sum + row.total,
    0,
  );
  const aiHelpfulTotal = stats.aiHelpful.reduce(
    (sum, row) => sum + row.total,
    0,
  );
  const thumbsUp = stats.aiHelpful.find((row) => row.value === "up")?.total ?? 0;
  const thumbsDown =
    stats.aiHelpful.find((row) => row.value === "down")?.total ?? 0;
  const lowRatings = stats.ratingStars
    .filter((row) => row.stars <= 3)
    .reduce((sum, row) => sum + row.total, 0);
  const lowRatingReasonTotal = stats.lowRatingReasons.reduce(
    (sum, row) => sum + row.total,
    0,
  );
  const previewWouldWantTotal = stats.previewWouldWant.reduce(
    (sum, row) => sum + row.total,
    0,
  );
  const previewChannelTotal = stats.previewChannel.reduce(
    (sum, row) => sum + row.total,
    0,
  );
  const previewReactionTotal = stats.previewReaction.reduce(
    (sum, row) => sum + row.total,
    0,
  );

  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className="flex justify-end">
        <form action={signOut}>
          <button
            type="submit"
            className="text-sm text-zinc-500 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Sign out
          </button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section
          title="Sessions"
          description={`${stats.totalSessions.toLocaleString("en-GB")} sessions in total. Returned counts sessions with My Home visits on two or more different dates.`}
        >
          <MetricRow
            label="Rating submissions"
            count={stats.ratingSubmissions}
            percentText={`${percent(stats.ratingSubmissions, stats.totalSessions)} of all sessions`}
          />
          <MetricRow
            label="Sessions that rated a job 4 or 5 stars"
            count={stats.goodRatingSessions}
            percentText={`${percent(stats.goodRatingSessions, stats.totalSessions)} of all sessions`}
          />
          <MetricRow
            label="Sessions that rated a job 1 to 3 stars"
            count={stats.lowRatingSessions}
            percentText={`${percent(stats.lowRatingSessions, stats.totalSessions)} of all sessions`}
          />
          <MetricRow
            label="Finished a debrief"
            count={stats.debriefSessions}
            percentText={`${percent(stats.debriefSessions, stats.goodRatingSessions)} of 4-5 ratings`}
          />
          <MetricRow
            label="Returned to My Home on a later day"
            count={stats.returnedLaterSessions}
            percentText={`${percent(stats.returnedLaterSessions, stats.totalSessions)} of all sessions`}
          />
          <MetricRow
            label="Used Something's wrong?"
            count={stats.wrongSessions}
            percentText={`${percent(stats.wrongSessions, stats.totalSessions)} of all sessions`}
          />
        </Section>

        <Section
          title="Reminders"
          description="At most three suggested reminders per plan. Reminders the customer set themselves are counted in the Something's wrong? card."
        >
          <MetricRow
            label="Shown"
            count={stats.remindersShown}
            percentText="100% of shown"
          />
          <MetricRow
            label="Saved"
            count={stats.remindersSaved}
            percentText={`${percent(stats.remindersSaved, stats.remindersShown)} of shown`}
          />
          <MetricRow
            label="Marked Not needed"
            count={stats.remindersNotNeeded}
            percentText={`${percent(stats.remindersNotNeeded, stats.remindersShown)} of shown`}
          />
          <MetricRow
            label="Calendar files downloaded"
            count={stats.downloads}
            percentText={`${percent(stats.downloadedReminders, stats.remindersSaved)} of saved downloaded`}
          />
          <MetricRow
            label="Reason quote passed at first try"
            count={stats.quoteFirstTry.passed}
            percentText={`${percent(stats.quoteFirstTry.passed, stats.quoteFirstTry.returned)} of ${stats.quoteFirstTry.returned.toLocaleString("en-GB")} returned`}
          />
        </Section>

        <Section
          title="AI answers"
          description="Helpfulness votes are one per card or answer; changing a vote updates it. An AI call counts as failed only when the final result was unusable after any retries."
        >
          <MetricRow
            label="Thumbs up"
            count={thumbsUp}
            percentText={`${percent(thumbsUp, aiHelpfulTotal)} of votes`}
          />
          <MetricRow
            label="Thumbs down"
            count={thumbsDown}
            percentText={`${percent(thumbsDown, aiHelpfulTotal)} of votes`}
          />
          <MetricRow
            label="AI calls with no usable result"
            count={stats.aiCalls.failed}
            percentText={`${percent(stats.aiCalls.failed, stats.aiCalls.total)} of ${stats.aiCalls.total.toLocaleString("en-GB")} calls`}
          />
        </Section>
      </div>

      <Section
        title="Ratings by star"
        description="Every rating submitted, by the stars given."
      >
        {stats.ratingSubmissions === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No ratings yet.
          </p>
        ) : (
          <div>
            {stats.ratingStars.map((row) => (
              <MetricRow
                key={row.stars}
                label={`${row.stars} ${row.stars === 1 ? "star" : "stars"}`}
                count={row.total}
                percentText={`${percent(row.total, stats.ratingSubmissions)} of ratings`}
              />
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Low ratings (1 to 3 stars)"
        description="Jobs rated 1 to 3 stars, and the reasons customers chose for what could have been better. A customer may choose more than one reason."
      >
        <MetricRow
          label="Low ratings"
          count={lowRatings}
          percentText={`${percent(lowRatings, stats.ratingSubmissions)} of ratings`}
        />
        <MetricRow
          label="Customers who told us more"
          count={stats.lowRatingFeedbackRows}
          percentText={`${percent(stats.lowRatingFeedbackRows, lowRatings)} of low ratings`}
        />
        {LOW_RATING_REASONS.map((reason) => {
          const count =
            stats.lowRatingReasons.find((row) => row.reason === reason.value)
              ?.total ?? 0;

          return (
            <MetricRow
              key={reason.value}
              label={reason.label}
              count={count}
              percentText={`${percent(count, lowRatingReasonTotal)} of reasons chosen`}
            />
          );
        })}
      </Section>

      <Section
        title="Reminder preview"
        description="The mock-up preview shown after a customer's first saved reminder, and what they said about it. The questions are optional, so each split has its own total."
      >
        <MetricRow
          label="Sessions that saw the preview"
          count={stats.previewSessions}
          percentText="One per session"
        />
        <MetricRow
          label="Responses answered"
          count={stats.previewAnswered}
          percentText={`${percent(stats.previewAnswered, stats.previewSessions)} of sessions`}
        />

        <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Would you want reminders like this?
        </h3>
        {WOULD_WANT_OPTIONS.map((option) => {
          const count =
            stats.previewWouldWant.find((row) => row.value === option.value)
              ?.total ?? 0;

          return (
            <MetricRow
              key={option.value}
              label={option.label}
              count={count}
              percentText={`${percent(count, previewWouldWantTotal)} of answers`}
            />
          );
        })}

        <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          How would you like to get them?
        </h3>
        {CHANNEL_OPTIONS.map((option) => {
          const count =
            stats.previewChannel.find((row) => row.value === option.value)
              ?.total ?? 0;

          return (
            <MetricRow
              key={option.value}
              label={option.label}
              count={count}
              percentText={`${percent(count, previewChannelTotal)} of answers`}
            />
          );
        })}

        <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          If this notification arrived, what would you do?
        </h3>
        {REACTION_OPTIONS.map((option) => {
          const count =
            stats.previewReaction.find((row) => row.value === option.value)
              ?.total ?? 0;

          return (
            <MetricRow
              key={option.value}
              label={option.label}
              count={count}
              percentText={`${percent(count, previewReactionTotal)} of answers`}
            />
          );
        })}

        <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Latest 20 notes
        </h3>
        {stats.previewNotes.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            No notes yet.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-3">
            {stats.previewNotes.map((entry, index) => (
              <li
                key={`${entry.createdAt.toISOString()}-${index}`}
                className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold uppercase">
                    {entry.sessionLabel}
                  </span>
                  <span>{formatDate(entry.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
                  {entry.note}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="My Home visits"
        description="Days each session opened My Home, by anonymous label. Days are UTC calendar days, and each session/day counts once."
      >
        {stats.homeVisitDays.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No My Home visits yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[20rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-left dark:border-zinc-700">
                  <th className="py-2 pr-3 font-medium text-zinc-500 dark:text-zinc-400">
                    Session
                  </th>
                  <th className="py-2 font-medium text-zinc-500 dark:text-zinc-400">
                    Total days opened My Home
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.homeVisitDays.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                  >
                    <th className="py-2 pr-3 text-left font-medium text-zinc-700 dark:text-zinc-300">
                      {row.label}
                    </th>
                    <td className="py-2 text-zinc-900 dark:text-zinc-100">
                      {row.days.toLocaleString("en-GB")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Something's wrong? reminders"
        description="Reminders the customer set from Something's wrong?, split by the time option they chose. A follow-up answer means they later answered the one-tap follow-up."
      >
        {stats.wrongRemindersTotal === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No Something&apos;s wrong? reminders yet.
          </p>
        ) : (
          <div>
            {Object.entries(WRONG_WHEN_LABELS).map(([value, label]) => {
              const count =
                stats.wrongReminderChoices.find((row) => row.choice === value)
                  ?.total ?? 0;

              return (
                <MetricRow
                  key={value}
                  label={label}
                  count={count}
                  percentText={`${percent(count, stats.wrongRemindersTotal)} of scheduled`}
                />
              );
            })}
            <MetricRow
              label="Total scheduled"
              count={stats.wrongRemindersTotal}
              percentText=""
            />
            <MetricRow
              label="Had a follow-up answer"
              count={stats.wrongRemindersWithFollowup}
              percentText={`${percent(stats.wrongRemindersWithFollowup, stats.wrongRemindersTotal)} of scheduled`}
            />
          </div>
        )}
      </Section>

      <Section
        title="Home to-do list"
        description="Items the customer added to the to-do list on My Home. Outside the 8 categories means we kept their text but could not suggest a service."
      >
        {stats.todoItemsAdded === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No to-do items yet.
          </p>
        ) : (
          <div>
            <MetricRow
              label="Items added"
              count={stats.todoItemsAdded}
              percentText="100% of added"
            />
            <MetricRow
              label="Got a reminder"
              count={stats.todoItemsWithReminder}
              percentText={`${percent(stats.todoItemsWithReminder, stats.todoItemsAdded)} of added`}
            />
            <MetricRow
              label="Marked done"
              count={stats.todoItemsDone}
              percentText={`${percent(stats.todoItemsDone, stats.todoItemsAdded)} of added`}
            />
            <MetricRow
              label="Outside the 8 categories"
              count={stats.todoItemsUnsupported}
              percentText={`${percent(stats.todoItemsUnsupported, stats.todoItemsAdded)} of added`}
            />
          </div>
        )}
      </Section>

      <Section
        title="What would you do?"
        description="Answers to the question on each saved reminder."
      >
        {wouldActTotal === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No answers yet.
          </p>
        ) : (
          <div>
            {WOULD_ACT_OPTIONS.map((option) => {
              const count =
                stats.wouldAct.find((row) => row.value === option.value)
                  ?.total ?? 0;

              return (
                <MetricRow
                  key={option.value}
                  label={option.label}
                  count={count}
                  percentText={`${percent(count, wouldActTotal)} of answers`}
                />
              );
            })}
          </div>
        )}
      </Section>

      <Section
        title="Follow-up answers"
        description="One tap from the reminder's calendar file, by checkpoint."
      >
        {stats.followups.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No follow-up answers yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-left dark:border-zinc-700">
                  <th className="py-2 pr-3 font-medium text-zinc-500 dark:text-zinc-400">
                    Checkpoint
                  </th>
                  {FOLLOWUP_OUTCOMES.map((outcome) => (
                    <th
                      key={outcome.value}
                      className="py-2 pr-3 font-medium text-zinc-500 dark:text-zinc-400"
                    >
                      {outcome.label}
                    </th>
                  ))}
                  <th className="py-2 font-medium text-zinc-500 dark:text-zinc-400">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {CHECKPOINTS.map((checkpoint) => {
                  const total = followupTotal(stats, checkpoint);

                  return (
                    <tr
                      key={checkpoint}
                      className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                    >
                      <th className="py-2 pr-3 text-left font-medium text-zinc-700 dark:text-zinc-300">
                        {checkpoint} days
                      </th>
                      {FOLLOWUP_OUTCOMES.map((outcome) => {
                        const count = followupTotal(
                          stats,
                          checkpoint,
                          outcome.value,
                        );

                        return (
                          <td
                            key={outcome.value}
                            className="py-2 pr-3 text-zinc-900 dark:text-zinc-100"
                          >
                            {count.toLocaleString("en-GB")}
                            <span className="ml-1 text-zinc-500 dark:text-zinc-400">
                              ({percent(count, total)})
                            </span>
                          </td>
                        );
                      })}
                      <td className="py-2 font-semibold text-zinc-900 dark:text-zinc-100">
                        {total.toLocaleString("en-GB")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Latest 20 reminders"
        description="Newest plans first. The quote is the customer's own words that justified each reminder."
      >
        {stats.latestReminders.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No reminders yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {stats.latestReminders.map((reminder, index) => (
              <li
                key={`${reminder.createdAt.toISOString()}-${index}`}
                className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold uppercase">
                    {reminder.category}
                  </span>
                  <span>{reminder.confidence} confidence</span>
                  <span>{STATUS_LABELS[reminder.status] ?? reminder.status}</span>
                  <span>{formatDate(reminder.createdAt)}</span>
                </div>
                <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
                  {reminder.title}
                </p>
                <blockquote className="mt-1 border-l-2 border-zinc-300 pl-3 text-sm text-zinc-600 italic dark:border-zinc-600 dark:text-zinc-400">
                  “{reminder.reasonQuote}”
                </blockquote>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Latest 20 Something's wrong? entries"
        description="Newest first."
      >
        {stats.latestProblems.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No entries yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {stats.latestProblems.map((problem, index) => (
              <li
                key={`${problem.createdAt.toISOString()}-${index}`}
                className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold uppercase">
                    {problem.aiCategory}
                  </span>
                  <span>{formatDate(problem.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
                  {problem.description}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Export"
        description="Every table as a CSV file. Session ids never leave the database; rows carry labels like S01, S02."
      >
        <ExportButton />
      </Section>
    </div>
  );
}

async function AdminContent() {
  if (!(await isAdminSession())) {
    return <AdminLoginForm />;
  }

  const stats = await getAdminStats();

  return <Dashboard stats={stats} />;
}

export default function AdminPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-4 py-12 sm:px-6 dark:bg-black">
      <div className="w-full max-w-5xl">
        <Link
          href="/"
          className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          ← Home Memory
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Admin dashboard
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Internal numbers for the Home Memory prototype.
        </p>
        <Suspense
          fallback={<p className="mt-8 text-sm text-zinc-500">Loading…</p>}
        >
          <AdminContent />
        </Suspense>
      </div>
    </main>
  );
}
