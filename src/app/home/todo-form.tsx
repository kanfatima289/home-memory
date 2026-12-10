"use client";

import { useActionState, useEffect, useRef } from "react";
import { PrivacyNotice } from "@/components/privacy-notice";
import { AiProgress, TODO_PROGRESS_STEPS } from "@/components/ai-progress";
import { addTodoItem, type TodoAddState } from "./todo-actions";

const MAX_TEXT_LENGTH = 1000;

const initialState: TodoAddState = { error: null, addedId: null };

export function TodoForm() {
  const [state, formAction, pending] = useActionState(
    addTodoItem,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the box after a save. On an error the typed text stays.
  useEffect(() => {
    if (state.addedId) {
      formRef.current?.reset();
    }
  }, [state.addedId]);

  return (
    <form ref={formRef} action={formAction}>
      <label
        htmlFor="todoText"
        className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100"
      >
        Something else at home you&apos;ve been meaning to sort out?
      </label>
      <textarea
        id="todoText"
        name="todoText"
        rows={3}
        maxLength={MAX_TEXT_LENGTH}
        className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
      ></textarea>
      <PrivacyNotice />

      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-3 h-10 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
      >
        {pending ? "Adding…" : "Add"}
      </button>

      {pending ? <AiProgress steps={TODO_PROGRESS_STEPS} /> : null}
    </form>
  );
}
