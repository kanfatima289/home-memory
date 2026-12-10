"use client";

import { useActionState } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import { AiProgress, PLAN_PROGRESS_STEPS } from "@/components/ai-progress";
import { monthLabel } from "@/lib/month-label";
import { saveDebrief, type DebriefState } from "../actions";

const MAX_TEXT_LENGTH = 1000;

const initialState: DebriefState = { error: null };

export type RatedJob = {
  category: string;
  doneMonth: string;
  rating: number | null;
};

export function DebriefForm({ job }: { job: RatedJob }) {
  const [state, formAction, pending] = useActionState(
    saveDebrief,
    initialState,
  );

  const rating = job.rating ?? 0;

  return (
    <form action={formAction} className="flex w-full max-w-2xl flex-col gap-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          The job you rated
        </p>
        <p className="mt-1 text-lg font-semibold text-black dark:text-zinc-50">
          {job.category}
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Service done in {monthLabel(job.doneMonth)}
        </p>
        {rating > 0 ? (
          <p
            className="mt-2 text-xl text-amber-500 dark:text-amber-400"
            aria-label={`${rating} out of 5 stars`}
          >
            {"★".repeat(rating)}
            <span className="text-zinc-300 dark:text-zinc-600">
              {"★".repeat(5 - rating)}
            </span>
          </p>
        ) : null}
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}

      <fieldset className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
        <legend className="px-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Your notes about the job you just rated
        </legend>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          All three are optional.
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Even one short note makes your reminders more specific.
        </p>

        <div className="mt-4 flex flex-col gap-5">
          <div>
            <label
              htmlFor="proPointedOut"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              What did the professional point out?
            </label>
            <textarea
              id="proPointedOut"
              name="proPointedOut"
              rows={3}
              maxLength={MAX_TEXT_LENGTH}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <PrivacyNotice />
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              If there&apos;s nothing to add, you can leave the boxes empty.
            </p>
          </div>

          <div>
            <label
              htmlFor="leftUndone"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              What was left undone or put off?
            </label>
            <textarea
              id="leftUndone"
              name="leftUndone"
              rows={3}
              maxLength={MAX_TEXT_LENGTH}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <PrivacyNotice />
          </div>

          <div>
            <label
              htmlFor="noticed"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Has anything come up since the job?
            </label>
            <textarea
              id="noticed"
              name="noticed"
              rows={3}
              maxLength={MAX_TEXT_LENGTH}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <PrivacyNotice />
          </div>
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending}
        className="h-12 self-start rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
      >
        {pending ? "Saving…" : "Save my debrief"}
      </button>

      {pending ? <AiProgress steps={PLAN_PROGRESS_STEPS} /> : null}
    </form>
  );
}
