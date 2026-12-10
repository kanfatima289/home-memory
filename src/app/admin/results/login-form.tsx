"use client";

import { useActionState } from "react";
import { signIn, type AdminLoginState } from "./actions";

const initialState: AdminLoginState = { error: null };

export function AdminLoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <div className="mt-8 w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-900">
      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="admin-password"
            className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Admin password
          </label>
          <input
            id="admin-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        {state.error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:opacity-60 dark:hover:bg-[#ccc]"
        >
          {pending ? "Checking…" : "Open dashboard"}
        </button>
      </form>
    </div>
  );
}
