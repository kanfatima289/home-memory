"use client";

import { useActionState } from "react";
import { answerAiHelpful } from "@/app/ai-helpful-actions";
import {
  AI_HELPFUL_QUESTION,
  type AiHelpfulState,
  type AiHelpfulValue,
} from "@/lib/ai-feedback";

const THUMB_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border text-base transition-colors disabled:opacity-60";
const THUMB_IDLE =
  "border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-950 dark:hover:bg-zinc-800";
const THUMB_CHOSEN =
  "border-zinc-900 bg-zinc-900 dark:border-zinc-100 dark:bg-zinc-100";

export function AiFeedback({
  suggestionId,
  problemId,
  initialValue = null,
  compact = false,
}: {
  suggestionId?: string;
  problemId?: string;
  initialValue?: AiHelpfulValue | null;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(answerAiHelpful, {
    value: initialValue,
    error: null,
  } satisfies AiHelpfulState);

  const value = state.value;

  return (
    <form
      action={formAction}
      className={
        compact
          ? "mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400"
          : "mt-4 flex flex-wrap items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300"
      }
    >
      {suggestionId ? (
        <input type="hidden" name="suggestionId" value={suggestionId} />
      ) : null}
      {problemId ? (
        <input type="hidden" name="problemId" value={problemId} />
      ) : null}
      <span>{AI_HELPFUL_QUESTION}</span>
      <button
        type="submit"
        name="value"
        value="up"
        disabled={pending}
        aria-label="Yes, helpful"
        aria-pressed={value === "up"}
        className={`${THUMB_CLASS} ${value === "up" ? THUMB_CHOSEN : THUMB_IDLE}`}
      >
        <span aria-hidden="true">👍</span>
      </button>
      <button
        type="submit"
        name="value"
        value="down"
        disabled={pending}
        aria-label="No, not helpful"
        aria-pressed={value === "down"}
        className={`${THUMB_CLASS} ${value === "down" ? THUMB_CHOSEN : THUMB_IDLE}`}
      >
        <span aria-hidden="true">👎</span>
      </button>
      {value ? (
        <span className="text-zinc-500 dark:text-zinc-400">
          Thanks for the feedback.
        </span>
      ) : null}
      {state.error ? (
        <span role="alert" className="text-red-700 dark:text-red-400">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}
