"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  WOULD_ACT_OPTIONS,
  formatSnoozedUntil,
} from "@/lib/feedback";
import {
  answerWouldAct,
  updateSuggestionStatus,
  type SuggestionActionState,
  type WouldActState,
} from "./actions";
import { SubmitButton } from "@/components/submit-button";
import { AiBadge } from "@/components/ai-badge";
import { AiFeedback } from "@/components/ai-feedback";
import { sourceLabel } from "@/lib/reminder-source";
import type { AiHelpfulValue } from "@/lib/ai-feedback";

const initialStatusState: SuggestionActionState = { status: null, error: null };
const initialAnswerState: WouldActState = { answered: false, error: null };

const CONFIDENCE_CLASS: Record<string, string> = {
  High: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  Medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  Low: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export type ReminderCardData = {
  id: string;
  category: string;
  title: string;
  dueText: string;
  confidence: string;
  reasonQuote: string;
  readyBrief: string;
  guidanceNote: string;
  status: "shown" | "saved" | "snoozed" | "not_needed" | "done";
  snoozedUntil: string | null;
  answered: boolean;
  source: string;
  quoteMatch: boolean;
  helpful: AiHelpfulValue | null;
};

export function ReminderCard({ reminder }: { reminder: ReminderCardData }) {
  const [statusState, statusAction] = useActionState(
    updateSuggestionStatus,
    initialStatusState,
  );
  const [answerState, answerAction] = useActionState(
    answerWouldAct,
    initialAnswerState,
  );

  const status = statusState.status ?? reminder.status;
  const answered = answerState.answered || reminder.answered;

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900 ${
        status === "not_needed" ? "opacity-70" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            {reminder.category}
          </span>
          {sourceLabel(reminder.source) ? (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-950 dark:text-violet-200">
              {sourceLabel(reminder.source)}
            </span>
          ) : null}
          <AiBadge
            variant={reminder.source === "plan" ? "plan" : "typed"}
          />
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              CONFIDENCE_CLASS[reminder.confidence] ?? CONFIDENCE_CLASS.Low
            }`}
          >
            {reminder.confidence} confidence
          </span>
        </div>
      </div>

      <h2 className="mt-2 text-lg font-semibold text-black dark:text-zinc-50">
        {reminder.title}
      </h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Due: {reminder.dueText}
      </p>

      <blockquote className="mt-3 border-l-2 border-zinc-300 pl-3 text-sm text-zinc-600 italic dark:border-zinc-600 dark:text-zinc-400">
        Because you said: “{reminder.reasonQuote}”
      </blockquote>

      {reminder.quoteMatch ? (
        <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          Matches your words ✓
        </p>
      ) : null}

      <details className="mt-4 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
          Ready Brief
        </summary>
        <ul className="list-disc space-y-1 px-8 pb-4 text-sm text-zinc-700 dark:text-zinc-300">
          {reminder.readyBrief.split("\n").map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      </details>

      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        {reminder.guidanceNote}
      </p>

      {status === "shown" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={statusAction}>
            <input type="hidden" name="suggestionId" value={reminder.id} />
            <input type="hidden" name="status" value="saved" />
            <SubmitButton
              label="Save as reminder"
              pendingLabel="Saving…"
              variant="primary"
            />
          </form>
          <form action={statusAction}>
            <input type="hidden" name="suggestionId" value={reminder.id} />
            <input type="hidden" name="status" value="snoozed" />
            <SubmitButton label="Snooze for 2 weeks" pendingLabel="Snoozing…" />
          </form>
          <form action={statusAction}>
            <input type="hidden" name="suggestionId" value={reminder.id} />
            <input type="hidden" name="status" value="not_needed" />
            <SubmitButton label="Not needed" pendingLabel="Saving…" />
          </form>
        </div>
      ) : (
        <p className="mt-4 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {status === "saved" ? "Saved as a reminder" : null}
          {status === "snoozed"
            ? `Snoozed for 2 weeks${
                reminder.snoozedUntil
                  ? ` (until ${formatSnoozedUntil(new Date(reminder.snoozedUntil))})`
                  : ""
              }`
            : null}
          {status === "not_needed" ? "Marked as not needed" : null}
          {status === "done" ? "Marked as done" : null}
        </p>
      )}

      {status === "saved" ? (
        <Link
          href={`/preview?reminder=${reminder.id}&from=/home`}
          className="mt-3 inline-flex rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900"
        >
          See how reminders could reach you
        </Link>
      ) : null}

      {statusState.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {statusState.error}
        </p>
      ) : null}

      {status === "saved" && !answered ? (
        <div className="mt-4 rounded-lg bg-zinc-50 p-4 dark:bg-zinc-950">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            When this reminder is due, what would you do?
          </p>
          <form action={answerAction} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="suggestionId" value={reminder.id} />
            {WOULD_ACT_OPTIONS.map((option) => (
              <SubmitButton
                key={option.value}
                label={option.label}
                pendingLabel="Saving…"
                name="answer"
                value={option.value}
              />
            ))}
          </form>
          {answerState.error ? (
            <p
              role="alert"
              className="mt-2 text-sm text-red-700 dark:text-red-400"
            >
              {answerState.error}
            </p>
          ) : null}
        </div>
      ) : null}

      {status === "saved" && answered ? (
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          Thanks — noted.
        </p>
      ) : null}

      <AiFeedback
        suggestionId={reminder.id}
        initialValue={reminder.helpful}
      />
    </li>
  );
}
