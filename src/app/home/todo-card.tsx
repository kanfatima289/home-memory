"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { CalendarButtons } from "@/components/calendar-buttons";
import { AiBadge } from "@/components/ai-badge";
import { AiFeedback } from "@/components/ai-feedback";
import { calendarFileName, followupUrl } from "@/lib/ics";
import type { AiHelpfulValue } from "@/lib/ai-feedback";
import {
  WHEN_OPTIONS,
  resolveWhen,
  toLocalInputValue,
  type ReminderChoice,
} from "@/lib/reminder-when";
import { buildTodoReminderEvent } from "@/lib/todo-reminder-ics";
import {
  completeTodoItem,
  removeTodoItem,
  saveTodoReminder,
  type TodoItemState,
  type TodoReminderState,
} from "./todo-actions";

export type TodoCardData = {
  id: string;
  kind: string;
  category: string;
  dueText: string;
  dueInDays: number;
  confidence: string;
  reasonQuote: string;
  readyBrief: string;
  guidanceNote: string;
  status: string;
  dueAtIso: string | null;
  quoteMatch: boolean;
  helpful: AiHelpfulValue | null;
};

const CONFIDENCE_CLASS: Record<string, string> = {
  High: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  Medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  Low: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

const initialItemState: TodoItemState = { error: null };

const initialReminderState: TodoReminderState = {
  status: "idle",
  error: null,
  saved: null,
};

function formatExact(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function suggestedDate(dueInDays: number, now: Date): Date {
  const date = new Date(now);
  date.setDate(date.getDate() + dueInDays);
  date.setHours(10, 0, 0, 0);
  const earliest = new Date(now.getTime() + 60 * 60 * 1000);
  return date < earliest ? earliest : date;
}

export function TodoCard({
  item,
  siteUrl,
}: {
  item: TodoCardData;
  siteUrl: string;
}) {
  const [doneState, doneAction] = useActionState(
    completeTodoItem,
    initialItemState,
  );
  const [removeState, removeAction] = useActionState(
    removeTodoItem,
    initialItemState,
  );
  const [saveState, saveAction, savePending] = useActionState(
    saveTodoReminder,
    initialReminderState,
  );
  const [choice, setChoice] = useState<ReminderChoice>("date");
  const [dateValue, setDateValue] = useState(() => {
    const at = new Date();
    const suggested = suggestedDate(item.dueInDays, at);
    const latest = new Date(at.getTime() + 90 * 86_400_000);
    return toLocalInputValue(suggested > latest ? latest : suggested);
  });

  const isService = item.kind === "service";
  const now = new Date();
  const maxDate = new Date(now.getTime() + 90 * 86_400_000);
  const when = resolveWhen(choice, dateValue);
  const reminderLabel =
    saveState.saved?.dueLabel ??
    (item.dueAtIso ? formatExact(new Date(item.dueAtIso)) : null);
  const reminderStartIso = saveState.saved?.startIso ?? item.dueAtIso;
  const reminderEvent = reminderStartIso
    ? buildTodoReminderEvent({
        suggestionId: item.id,
        category: item.category,
        readyBrief: item.readyBrief,
        customerWords: item.reasonQuote,
        start: new Date(reminderStartIso),
        siteUrl,
      })
    : null;

  return (
    <li className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          {isService ? item.category : "Your note"}
        </span>
        {isService ? (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              CONFIDENCE_CLASS[item.confidence] ?? CONFIDENCE_CLASS.Low
            }`}
          >
            {item.confidence} confidence
          </span>
        ) : null}
        <AiBadge variant="typed" />
      </div>

      {isService ? (
        <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
          Suggested timing:{" "}
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {item.dueText}
          </span>{" "}
          (about {item.dueInDays} {item.dueInDays === 1 ? "day" : "days"})
        </p>
      ) : null}

      <blockquote className="mt-3 border-l-2 border-zinc-300 pl-3 text-sm text-zinc-600 italic dark:border-zinc-600 dark:text-zinc-400">
        In your words: “{item.reasonQuote}”
      </blockquote>

      {item.quoteMatch ? (
        <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          Matches your words ✓
        </p>
      ) : null}

      {isService ? (
        <details className="mt-4 rounded-lg border border-zinc-200 dark:border-zinc-700">
          <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            Ready Brief
          </summary>
          <ul className="list-disc space-y-1 px-8 pb-4 text-sm text-zinc-700 dark:text-zinc-300">
            {item.readyBrief.split("\n").map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      ) : (
        <p
          className={`mt-4 rounded-lg p-3 text-sm font-medium ${
            item.kind === "unsafe"
              ? "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200"
              : "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100"
          }`}
        >
          {item.readyBrief}
        </p>
      )}

      {isService ? (
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          {item.guidanceNote}
        </p>
      ) : null}

      {isService && reminderLabel && reminderEvent ? (
        <div className="mt-4">
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
            Reminder set for {reminderLabel}. It is also on your My reminders
            page.
          </p>
          <p className="mt-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">
            Add it to your calendar:
          </p>
          <div className="mt-2">
            <CalendarButtons
              event={reminderEvent}
              downloadEvents={[reminderEvent]}
              fileName={calendarFileName(reminderEvent.title, item.id)}
              followupUrl={followupUrl(siteUrl, item.id, 30)}
            />
          </div>
          <Link
            href={`/preview?reminder=${item.id}&from=/home`}
            className="mt-4 inline-flex rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900"
          >
            See how reminders could reach you
          </Link>
        </div>
      ) : null}

      {isService && !reminderLabel ? (
        <details className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-700">
          <summary className="inline-flex h-10 cursor-pointer items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]">
            Remind me to book
          </summary>
          <form action={saveAction} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="todoId" value={item.id} />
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
                    htmlFor={`remindAt-${item.id}`}
                    className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                  >
                    Date and time
                  </label>
                  <input
                    id={`remindAt-${item.id}`}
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
                  Reminder for {formatExact(when)}
                </p>
              ) : null}

              {saveState.error ? (
                <p
                  role="alert"
                  className="text-sm text-red-700 dark:text-red-400"
                >
                  {saveState.error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={savePending || !when}
                className="h-10 self-start rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
              >
                {savePending ? "Saving…" : "Save reminder"}
              </button>
            </form>
        </details>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <form action={doneAction}>
          <input type="hidden" name="todoId" value={item.id} />
          <SubmitButton label="Done" pendingLabel="Saving…" />
        </form>
        <form action={removeAction}>
          <input type="hidden" name="todoId" value={item.id} />
          <SubmitButton label="Remove" pendingLabel="Removing…" />
        </form>
      </div>

      {doneState.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {doneState.error}
        </p>
      ) : null}
      {removeState.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {removeState.error}
        </p>
      ) : null}

      <AiFeedback suggestionId={item.id} initialValue={item.helpful} />
    </li>
  );
}
