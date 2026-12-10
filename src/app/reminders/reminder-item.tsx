"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import {
  addDays,
  buildIcs,
  calendarFileName,
  followupLine,
  formatHumanDate,
  type CalendarEvent,
  type FollowupCheckpoint,
} from "@/lib/ics";
import { sourceLabel } from "@/lib/reminder-source";
import { removeSavedReminder, recordCalendarDownload, type RemoveReminderState } from "./actions";

export type ReminderItemData = {
  id: string;
  category: string;
  title: string;
  dueText: string;
  confidence: string;
  reasonQuote: string;
  readyBrief: string;
  guidanceNote: string;
  createdAtIso: string;
  savedAtIso: string;
  dueInDays: number;
  dueAtIso: string | null;
  source: string;
};

const FOLLOWUP_CHECKPOINTS: FollowupCheckpoint[] = [30, 60, 90];

const initialRemoveState: RemoveReminderState = { error: null };

function withFollowupLine(readyBrief: string, line: string): string {
  return `${readyBrief}\n\n${line}`;
}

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

function siteUrlFromEnv(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configured) {
    return configured;
  }

  return typeof window === "undefined" ? "" : window.location.origin;
}

export function ReminderItem({ reminder }: { reminder: ReminderItemData }) {
  const [withFollowups, setWithFollowups] = useState(false);
  const [removeState, removeAction] = useActionState(
    removeSavedReminder,
    initialRemoveState,
  );

  // Customer-set reminders store the exact time they chose. Plan reminders
  // only have a relative due day, as before.
  const dueDate = reminder.dueAtIso
    ? new Date(reminder.dueAtIso)
    : addDays(new Date(reminder.createdAtIso), reminder.dueInDays);
  const savedAt = new Date(reminder.savedAtIso);
  const checkboxId = `followups-${reminder.id}`;
  const calendarTitle =
    reminder.source === "wrong" || reminder.source === "todo"
      ? `Book a ${reminder.category} service`
      : reminder.title;

  function downloadCalendar() {
    void recordCalendarDownload({
      suggestionId: reminder.id,
      withFollowups,
    });

    const siteUrl = siteUrlFromEnv();
    const dueDescription = withFollowupLine(
      reminder.readyBrief,
      followupLine(siteUrl, reminder.id, 30),
    );

    const events: CalendarEvent[] = [
      reminder.dueAtIso
        ? {
            uid: `${reminder.id}-due@home-memory`,
            start: dueDate,
            end: new Date(dueDate.getTime() + 60 * 60 * 1000),
            title: calendarTitle,
            description: dueDescription,
          }
        : {
            uid: `${reminder.id}-due@home-memory`,
            date: dueDate,
            title: calendarTitle,
            description: dueDescription,
          },
    ];

    if (withFollowups) {
      for (const checkpoint of FOLLOWUP_CHECKPOINTS) {
        events.push({
          uid: `${reminder.id}-${checkpoint}@home-memory`,
          date: addDays(savedAt, checkpoint),
          title: reminder.title,
          description: withFollowupLine(
            reminder.readyBrief,
            followupLine(siteUrl, reminder.id, checkpoint),
          ),
        });
      }
    }

    const ics = buildIcs(events);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = calendarFileName(reminder.title, reminder.id);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <li className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            {reminder.category}
          </span>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {reminder.confidence} confidence
          </span>
          {sourceLabel(reminder.source) ? (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-950 dark:text-violet-200">
              {sourceLabel(reminder.source)}
            </span>
          ) : null}
        </div>
        <span className="text-xs text-zinc-600 dark:text-zinc-400">
          {reminder.dueAtIso
            ? reminder.source === "todo"
              ? `Due ${formatExact(dueDate)}`
              : `Due ${reminder.dueText}`
            : `Due ${formatHumanDate(dueDate)} (${reminder.dueText})`}
        </span>
      </div>

      <h2 className="mt-2 text-lg font-semibold text-black dark:text-zinc-50">
        {reminder.title}
      </h2>

      <blockquote className="mt-3 border-l-2 border-zinc-300 pl-3 text-sm text-zinc-600 italic dark:border-zinc-600 dark:text-zinc-400">
        Because you said: “{reminder.reasonQuote}”
      </blockquote>

      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        {reminder.guidanceNote}
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <label
          htmlFor={checkboxId}
          className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300"
        >
          <input
            id={checkboxId}
            type="checkbox"
            checked={withFollowups}
            onChange={(event) => setWithFollowups(event.target.checked)}
            className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-600"
          />
          Also add follow-up check-ins at 30, 60 and 90 days.
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadCalendar}
            className="h-10 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
          >
            Add to my calendar
          </button>

          <form action={removeAction}>
            <input type="hidden" name="suggestionId" value={reminder.id} />
            <SubmitButton
              label="Remove reminder"
              pendingLabel="Removing…"
              variant="secondary"
            />
          </form>
        </div>

        {removeState.error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {removeState.error}
          </p>
        ) : null}
      </div>
    </li>
  );
}
