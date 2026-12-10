"use client";

import { useActionState } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import { analyzeProblemAction, type ProblemState } from "./actions";

const MAX_TEXT_LENGTH = 1000;

const initialState: ProblemState = {
  status: "idle",
  message: null,
  limitReached: false,
  result: null,
};

export function ProblemForm() {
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
          {pending ? "Looking at that…" : "Tell me what to check"}
        </button>
      </form>

      {showResult && state.result ? (
        <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            Most likely category
          </p>
          <p className="mt-1 text-lg font-semibold text-black dark:text-zinc-50">
            {state.result.category}
          </p>

          {state.result.safetyNote ? (
            <p className="mt-3 rounded-lg bg-red-50 p-4 text-sm font-medium text-red-800 dark:bg-red-950 dark:text-red-200">
              {state.result.safetyNote}
            </p>
          ) : null}

          <h2 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            What you can safely check yourself
          </h2>
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
            {state.result.checks.map((check, index) => (
              <li key={index}>{check}</li>
            ))}
          </ol>

          <h2 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            What a proper fix usually includes
          </h2>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
            {state.result.properFix.map((fix, index) => (
              <li key={index}>{fix}</li>
            ))}
          </ul>

          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
            General guidance, not a booking or a promise.
          </p>
        </section>
      ) : null}
    </div>
  );
}
