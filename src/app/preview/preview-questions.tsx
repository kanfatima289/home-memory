"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import {
  CHANNEL_OPTIONS,
  REACTION_OPTIONS,
  WOULD_WANT_OPTIONS,
} from "@/lib/preview";
import { savePreviewResponse, markPreviewSeen, type PreviewState } from "./actions";

const initialState: PreviewState = { error: null, saved: false };

const CHIP =
  "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm border-zinc-300 bg-white text-zinc-700 has-checked:border-zinc-900 has-checked:bg-zinc-900 has-checked:text-white dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-300 dark:has-checked:border-zinc-100 dark:has-checked:bg-zinc-100 dark:has-checked:text-zinc-900";

function OptionGroup({
  legend,
  name,
  options,
}: {
  legend: string;
  name: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        {legend}
      </legend>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Optional.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className={CHIP}>
            <input
              type="radio"
              name={name}
              value={option.value}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PreviewQuestions({
  suggestionId,
  returnTo,
}: {
  suggestionId: string;
  returnTo: string;
}) {
  const [state, formAction, pending] = useActionState(
    savePreviewResponse,
    initialState,
  );
  const router = useRouter();

  // Mark the preview as seen only after it actually renders. If the page fails
  // to load, the next save offers it again.
  useEffect(() => {
    void markPreviewSeen(suggestionId);
  }, [suggestionId]);

  useEffect(() => {
    if (!state.saved) {
      return;
    }

    const timer = setTimeout(() => router.push(returnTo), 1500);
    return () => clearTimeout(timer);
  }, [state.saved, returnTo, router]);

  if (state.saved) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Thanks, this helps.
        </p>
        <Link
          href={returnTo}
          className="mt-3 inline-block text-sm text-zinc-600 underline dark:text-zinc-400"
        >
          Back
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="suggestionId" value={suggestionId} />

      {state.error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}

      <OptionGroup
        legend="Would you want reminders like this?"
        name="wouldWant"
        options={WOULD_WANT_OPTIONS}
      />

      <OptionGroup
        legend="How would you like to get them?"
        name="channel"
        options={CHANNEL_OPTIONS}
      />

      <OptionGroup
        legend="If this notification arrived, what would you do?"
        name="reaction"
        options={REACTION_OPTIONS}
      />

      <div>
        <label
          htmlFor="preview-note"
          className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
        >
          What would make you tap it, or ignore it?
        </label>
        <textarea
          id="preview-note"
          name="note"
          rows={3}
          maxLength={1000}
          placeholder="Optional"
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <PrivacyNotice />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <Link
          href={returnTo}
          className="text-sm text-zinc-600 underline dark:text-zinc-400"
        >
          Skip
        </Link>
      </div>
    </form>
  );
}
