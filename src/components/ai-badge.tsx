"use client";

import Link from "next/link";
import { useRef } from "react";

const PANEL_START =
  "AI read what you typed, matched it to typical service guidance, and suggested this. Dates are general guidance and can be wrong.";

const PANEL_ENDINGS = {
  // Only a plan reminder's reason is a quote from the customer's notes.
  plan: "We checked that the reason quotes your own words.",
  // Something went wrong? and to-do cards reuse the customer's own text.
  typed: "We used only what you typed.",
} as const;

export function AiBadge({ variant }: { variant: keyof typeof PANEL_ENDINGS }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="How this AI suggestion was made"
        className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-800 transition-colors hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200 dark:hover:bg-violet-900"
      >
        <span aria-hidden="true">✦</span> AI
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="ai-panel-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-zinc-200 bg-white p-5 text-left text-zinc-900 backdrop:bg-black/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="ai-panel-title"
            className="text-base font-semibold text-black dark:text-zinc-50"
          >
            How this was made
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
          >
            Close
          </button>
        </div>
        <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300">
          {PANEL_START} {PANEL_ENDINGS[variant]}
        </p>
        <Link
          href="/how-it-works"
          className="mt-4 inline-block text-sm font-medium text-violet-800 underline dark:text-violet-300"
        >
          How Home Memory uses AI
        </Link>
      </dialog>
    </>
  );
}
