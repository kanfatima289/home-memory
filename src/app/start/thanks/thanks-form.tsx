"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import {
  LOW_RATING_REASONS,
  MAX_LOW_RATING_NOTE_LENGTH,
} from "@/lib/low-rating";
import { saveLowRatingFeedback, type LowRatingState } from "./actions";

const initialState: LowRatingState = { error: null, saved: false };

const PRIMARY_BUTTON =
  "flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-base font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]";

const SECONDARY_BUTTON =
  "flex h-12 items-center justify-center rounded-full border border-zinc-300 px-6 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800";

function Confirmation() {
  return (
    <div className="mt-6">
      <p className="text-base text-zinc-800 dark:text-zinc-200">
        Thanks, this has been noted.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        <Link href="/start" className={PRIMARY_BUTTON}>
          Rate another job
        </Link>
        <Link href="/home" className={SECONDARY_BUTTON}>
          Go to My plan
        </Link>
      </div>
    </div>
  );
}

export function ThanksForm({
  debriefId,
  alreadySaved,
}: {
  debriefId: string;
  alreadySaved: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    saveLowRatingFeedback,
    initialState,
  );
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (value: string) => {
    setSelected((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  if (alreadySaved || state.saved) {
    return <Confirmation />;
  }

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-6">
      <input type="hidden" name="debriefId" value={debriefId} />

      {state.error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}

      <fieldset>
        <legend className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          What could have been better?
        </legend>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Optional. Choose any that apply.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LOW_RATING_REASONS.map((reason) => {
            const checked = selected.includes(reason.value);

            return (
              <label
                key={reason.value}
                className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                  checked
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-300 bg-white text-zinc-700 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-300"
                }`}
              >
                <input
                  type="checkbox"
                  name="reasons"
                  value={reason.value}
                  checked={checked}
                  onChange={() => toggle(reason.value)}
                  className="sr-only"
                />
                {reason.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label
          htmlFor="low-rating-note"
          className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
        >
          Anything you&apos;d like to add?
        </label>
        <textarea
          id="low-rating-note"
          name="note"
          rows={4}
          maxLength={MAX_LOW_RATING_NOTE_LENGTH}
          placeholder="Optional"
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <PrivacyNotice />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-12 self-start rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
