"use client";

import { useActionState, useState } from "react";
import { usePathname } from "next/navigation";
import { AiProgress, PLAN_PROGRESS_STEPS } from "@/components/ai-progress";
import { refreshPlan, type RefreshState } from "./actions";

const initialState: RefreshState = { error: null, message: null };

export type PlanNotice = "ready" | "failed";

// A one-time note at the top of My plan, shown only right after a debrief was
// saved. The debrief action puts the marker in the URL; dismissing removes it so
// the note does not come back on reload.
export function PlanNoticeBanner({ status }: { status: PlanNotice }) {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [state, formAction, pending] = useActionState(
    refreshPlan,
    initialState,
  );

  if (dismissed) {
    return null;
  }

  function dismiss() {
    setDismissed(true);
    window.history.replaceState(null, "", pathname);
  }

  if (status === "ready") {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
      >
        <p className="font-medium">Your plan is ready.</p>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-full px-2 py-0.5 text-xs font-medium underline hover:no-underline"
        >
          Dismiss
        </button>
      </div>
    );
  }

  const settled = !pending && state.message !== null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100"
    >
      <p className="font-medium">
        We couldn&apos;t finish your plan just now. Nothing you saved is lost.
      </p>

      {settled ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p>{state.message}</p>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-full px-2 py-0.5 text-xs font-medium underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      ) : (
        <form action={formAction} className="mt-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-full border border-amber-300 px-4 py-1.5 text-xs font-medium transition-colors hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:hover:bg-amber-900"
          >
            {pending ? "Trying again…" : "Try again"}
          </button>

          {pending ? <AiProgress steps={PLAN_PROGRESS_STEPS} /> : null}

          {state.error ? (
            <p role="alert" className="mt-2 text-red-700 dark:text-red-400">
              {state.error}
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
}
