"use client";

import { useActionState } from "react";
import { AiProgress, PLAN_PROGRESS_STEPS } from "@/components/ai-progress";
import { refreshPlan, type RefreshState } from "./actions";

const initialState: RefreshState = { error: null, message: null };

export function RefreshPlanButton() {
  const [state, formAction, pending] = useActionState(
    refreshPlan,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        {pending ? "Refreshing…" : "Refresh my plan"}
      </button>
      {pending ? <AiProgress steps={PLAN_PROGRESS_STEPS} /> : null}
      {state.error ? (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
