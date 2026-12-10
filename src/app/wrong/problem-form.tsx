"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { PrivacyNotice } from "@/components/privacy-notice";
import { CalendarButtons } from "@/components/calendar-buttons";
import { AiBadge } from "@/components/ai-badge";
import { AiFeedback } from "@/components/ai-feedback";
import { AiProgress, WRONG_PROGRESS_STEPS } from "@/components/ai-progress";
import { calendarFileName, followupUrl } from "@/lib/ics";
import {
  WHEN_OPTIONS,
  resolveWhen,
  toLocalInputValue,
  type ReminderChoice,
} from "@/lib/reminder-when";
import { buildWrongReminderEvent } from "@/lib/wrong-reminder-ics";
import {
  analyzeProblemAction,
  saveWrongReminder,
  type ProblemState,
  type WrongReminderState,
} from "./actions";

const MAX_TEXT_LENGTH = 1000;

const initialState: ProblemState = {
  status: "idle",
  message: null,
  limitReached: false,
  result: null,
};

const initialSaveState: WrongReminderState = {
  status: "idle",
  error: null,
  saved: null,
};

type ProblemResult = NonNullable<ProblemState["result"]>;

function ReminderSection({
  result,
  siteUrl,
}: {
  result: ProblemResult;
  siteUrl: string;
}) {
  const [saveState, saveAction, savePending] = useActionState(
    saveWrongReminder,
    initialSaveState,
  );
  const [choice, setChoice] = useState<ReminderChoice>("evening");
  const [dateValue, setDateValue] = useState("");

  const when = resolveWhen(choice, dateValue);
  const now = new Date();
  const maxDate = new Date(now.getTime() + 90 * 86_400_000);

  if (saveState.status === "done" && saveState.saved) {
    const event = buildWrongReminderEvent({
      suggestionId: saveState.saved.suggestionId,
      category: result.category,
      description: result.description,
      checks: result.checks,
      properFix: result.properFix,
      start: new Date(saveState.saved.startIso),
      siteUrl,
    });

    return (
      <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-700">
        <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
          Saved. It is also on your My reminders page.
        </p>
        <p className="mt-4 text-sm font-medium text-zinc-800 dark:text-zinc-200">
          Add it to your calendar:
        </p>
        <div className="mt-2">
          <CalendarButtons
            event={event}
            downloadEvents={[event]}
            fileName={calendarFileName(event.title, saveState.saved.suggestionId)}
            followupUrl={followupUrl(
              siteUrl,
              saveState.saved.suggestionId,
              30,
            )}
          />
        </div>
        <Link
          href={`/preview?reminder=${saveState.saved.suggestionId}&from=/wrong`}
          className="mt-4 inline-flex rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900"
        >
          See how reminders could reach you
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-700">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        Want to sort this out?
      </h2>

      <form action={saveAction} className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="problemId" value={result.problemId} />
        <input
          type="hidden"
          name="whenIso"
          value={when ? when.toISOString() : ""}
        />
        <input
          type="hidden"
          name="offsetMinutes"
          value={String(new Date().getTimezoneOffset())}
        />

        <fieldset>
          <legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            When should we remind you to book?
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {WHEN_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                  choice === option.value
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-300 bg-white text-zinc-700 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="choice"
                  value={option.value}
                  checked={choice === option.value}
                  onChange={() => setChoice(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        {choice === "date" ? (
          <div>
            <label
              htmlFor="remindAt"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Date and time
            </label>
            <input
              id="remindAt"
              type="datetime-local"
              value={dateValue}
              min={toLocalInputValue(now)}
              max={toLocalInputValue(maxDate)}
              onChange={(event) => setDateValue(event.target.value)}
              className="mt-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
        ) : null}

        {when ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Reminder for{" "}
            {when.toLocaleString("en-GB", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
        ) : null}

        {saveState.error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {saveState.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={savePending || !when}
          className="h-11 self-start rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
        >
          {savePending ? "Saving…" : "Remind me to book"}
        </button>
      </form>
    </div>
  );
}

function ResultSection({
  result,
  siteUrl,
}: {
  result: ProblemResult;
  siteUrl: string;
}) {
  if (result.safetyNote) {
    return (
      <section className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950">
        <p className="text-sm font-medium text-red-800 dark:text-red-200">
          {result.safetyNote}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <AiBadge variant="typed" />
          <AiFeedback problemId={result.problemId} compact />
        </div>
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          Most likely category
        </p>
        <AiBadge variant="typed" />
      </div>
      <p className="mt-1 text-lg font-semibold text-black dark:text-zinc-50">
        {result.category}
      </p>

      <h2 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        What you can safely check yourself
      </h2>
      <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
        {result.checks.map((check, index) => (
          <li key={index}>{check}</li>
        ))}
      </ol>

      <h2 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        What a proper fix usually includes
      </h2>
      <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
        {result.properFix.map((fix, index) => (
          <li key={index}>{fix}</li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
        General guidance, not a booking or a promise.
      </p>

      <AiFeedback problemId={result.problemId} />

      <ReminderSection key={result.problemId} result={result} siteUrl={siteUrl} />
    </section>
  );
}

export function ProblemForm({ siteUrl }: { siteUrl: string }) {
  const [state, formAction, pending] = useActionState(
    analyzeProblemAction,
    initialState,
  );

  const disabled = pending || state.limitReached;
  const showResult = !pending && state.status === "success" && state.result;

  return (
    <div className="w-full">
      <form action={formAction} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            Describe the problem in your own words
          </label>
          <textarea
            id="description"
            name="description"
            rows={5}
            required
            maxLength={MAX_TEXT_LENGTH}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <PrivacyNotice />
        </div>

        {state.message ? (
          <p
            role={state.limitReached ? "status" : "alert"}
            className={
              state.limitReached
                ? "rounded-lg bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
                : "text-sm text-red-700 dark:text-red-400"
            }
          >
            {state.message}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={disabled}
          className="h-12 self-start rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
        >
          {pending ? "Checking…" : "Tell me what to check"}
        </button>
      </form>

      {pending ? <AiProgress steps={WRONG_PROGRESS_STEPS} /> : null}

      {showResult && state.result ? (
        <ResultSection result={state.result} siteUrl={siteUrl} />
      ) : null}
    </div>
  );
}
