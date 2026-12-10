"use client";

import { useActionState } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import { saveAnythingElse, type NoteState } from "./actions";

const MAX_TEXT_LENGTH = 1000;

const initialState: NoteState = { error: null, saved: false };

export function AnythingElseForm({ initial }: { initial: string }) {
  const [state, formAction, pending] = useActionState(
    saveAnythingElse,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900"
    >
      <label
        htmlFor="anythingElse"
        className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100"
      >
        Anything else at home you&apos;ve been meaning to sort out?
      </label>
      <textarea
        id="anythingElse"
        name="anythingElse"
        rows={3}
        maxLength={MAX_TEXT_LENGTH}
        defaultValue={initial}
        className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
      />
      <PrivacyNotice />

      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}

      {state.saved && !state.error ? (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Note saved.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-3 h-10 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
      >
        {pending ? "Saving…" : "Save note"}
      </button>
    </form>
  );
}
