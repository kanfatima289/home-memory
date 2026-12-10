"use client";

import { useActionState, useState } from "react";
import { SERVICE_CATEGORIES } from "@/lib/categories";
import { saveRating, type RatingState } from "./actions";

const initialState: RatingState = { error: null };
const STARS = [1, 2, 3, 4, 5] as const;

function StarRating() {
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  // Hovering previews a rating, otherwise every star up to the selected one is
  // filled. Leaving the row drops the preview and restores the saved choice.
  const shown = hovered ?? selected ?? 0;

  return (
    <fieldset>
      <legend className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        How was the job?
      </legend>
      <div
        className="mt-3 flex items-center gap-1 sm:gap-2"
        onMouseLeave={() => setHovered(null)}
      >
        {STARS.map((value) => (
          <label
            key={value}
            onMouseEnter={() => setHovered(value)}
            className="flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-lg"
          >
            <input
              type="radio"
              name="rating"
              value={value}
              required
              checked={selected === value}
              onChange={() => setSelected(value)}
              aria-label={`${value} out of 5`}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={`text-5xl leading-none transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-500 peer-focus-visible:ring-offset-2 ${
                value <= shown
                  ? "text-amber-500 dark:text-amber-400"
                  : "text-zinc-300 dark:text-zinc-600"
              }`}
            >
              ★
            </span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        {selected === null
          ? "No rating selected"
          : `${selected} out of 5 stars selected`}
      </p>
    </fieldset>
  );
}

export function RatingForm() {
  const [state, formAction, pending] = useActionState(saveRating, initialState);

  return (
    <div className="w-full max-w-md">
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
        Prototype: this screen stands in for the rating screen in the real app.
      </p>

      <form action={formAction} className="mt-6 flex flex-col gap-6">
        {state.error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {state.error}
          </p>
        ) : null}

        <fieldset className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
          <legend className="px-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Which service are you rating?
          </legend>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            In the real app, we would already know this from the booking.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rating-category"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Category
              </label>
              <select
                id="rating-category"
                name="category"
                required
                defaultValue=""
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="">Choose a category</option>
                {SERVICE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rating-month"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Month and year
              </label>
              <input
                id="rating-month"
                name="month"
                type="month"
                required
                min="2000-01"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>
        </fieldset>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
          <StarRating />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="h-12 self-start rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
        >
          {pending ? "Saving…" : "Send my rating"}
        </button>
      </form>
    </div>
  );
}
