"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { FOLLOWUP_OUTCOMES } from "@/lib/followup";
import { saveFollowup, type FollowupState } from "./actions";

const initialState: FollowupState = { status: "idle", message: null };

function OutcomeButton({ value, label }: { value: string; label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name="outcome"
      value={value}
      disabled={pending}
      className="min-h-16 w-full rounded-xl border border-zinc-300 bg-white px-5 py-4 text-center text-base font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
    >
      {label}
    </button>
  );
}

export function FollowupForm({
  suggestionId,
  checkpoint,
}: {
  suggestionId: string;
  checkpoint: number;
}) {
  const [state, formAction, pending] = useActionState(
    saveFollowup,
    initialState,
  );
  const [changing, setChanging] = useState(false);

  const showThanks = state.status === "done" && !changing && !pending;

  if (showThanks) {
    return (
      <div
        role="status"
        className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900"
      >
        <p className="text-2xl font-semibold text-black dark:text-zinc-50">
          Thank you
        </p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Your answer was saved.
        </p>
        <button
          type="button"
          onClick={() => setChanging(true)}
          className="mt-4 text-sm text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Change my answer
        </button>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={() => setChanging(false)}
      className="mt-6 flex flex-col gap-4"
    >
      <input type="hidden" name="suggestionId" value={suggestionId} />
      <input type="hidden" name="checkpoint" value={checkpoint} />

      {state.status === "error" && state.message ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {FOLLOWUP_OUTCOMES.map((option) => (
          <OutcomeButton
            key={option.value}
            value={option.value}
            label={option.label}
          />
        ))}
      </div>
    </form>
  );
}
