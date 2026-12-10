"use client";

import { useEffect, useState } from "react";

// Each label matches a real step of that flow. The sequence is only a display
// of those steps: it mounts while the real call is pending and never delays it.
export const PLAN_PROGRESS_STEPS = [
  "Reading your notes",
  "Matching to typical service intervals",
  "Checking the reasons against your words",
  "Preparing your plan",
] as const;

export const WRONG_PROGRESS_STEPS = [
  "Reading what you described",
  "Checking the guidance for safety",
  "Preparing your answer",
] as const;

export const TODO_PROGRESS_STEPS = [
  "Reading what you wrote",
  "Matching it to a service category",
  "Checking for safety",
  "Preparing your card",
] as const;

const STEP_INTERVAL_MS = 1500;

export function AiProgress({ steps }: { steps: readonly string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => Math.min(current + 1, steps.length - 1));
    }, STEP_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [steps]);

  return (
    <div className="mt-3">
      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
        Working on it
      </p>
      <p className="sr-only" aria-live="polite">
        {steps[index]}
      </p>
      <ol className="mt-2 flex flex-col gap-1 text-sm">
        {steps.map((step, position) => {
          const done = position < index;
          const current = position === index;

          return (
            <li
              key={step}
              className={
                done
                  ? "text-emerald-700 dark:text-emerald-300"
                  : current
                    ? "font-medium text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-400 dark:text-zinc-500"
              }
            >
              <span aria-hidden="true" className="mr-2 inline-block w-4">
                {done ? "✓" : current ? "•" : "○"}
              </span>
              {step}
              {current ? "…" : ""}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
