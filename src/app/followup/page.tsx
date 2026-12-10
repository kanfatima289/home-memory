import { eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { suggestions } from "@/db/schema";
import { isSuggestionId, parseCheckpoint } from "@/lib/followup";
import { FollowupForm } from "./followup-form";

export const metadata = {
  title: "Follow-up | Home Memory",
};

function InvalidLink() {
  return (
    <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
      <p className="text-zinc-700 dark:text-zinc-300">
        This follow-up link isn&apos;t valid, so nothing has been saved.
      </p>
      <Link
        href="/"
        className="mt-4 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        Go to Home Memory
      </Link>
    </div>
  );
}

async function FollowupContent({
  searchParams,
}: Pick<PageProps<"/followup">, "searchParams">) {
  const { s, c } = await searchParams;

  const suggestionId = typeof s === "string" ? s : null;
  const checkpoint = typeof c === "string" ? parseCheckpoint(c) : null;

  if (!suggestionId || !isSuggestionId(suggestionId) || !checkpoint) {
    return <InvalidLink />;
  }

  let suggestion:
    | {
        id: string;
        sessionId: string;
        category: string;
        title: string;
      }
    | undefined;

  try {
    [suggestion] = await db
      .select({
        id: suggestions.id,
        sessionId: suggestions.sessionId,
        category: suggestions.category,
        title: suggestions.title,
      })
      .from(suggestions)
      .where(eq(suggestions.id, suggestionId))
      .limit(1);
  } catch {
    return <InvalidLink />;
  }

  if (!suggestion) {
    return <InvalidLink />;
  }

  return (
    <div>
      <p className="mt-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
        {suggestion.category} — {suggestion.title}
      </p>
      <FollowupForm suggestionId={suggestion.id} checkpoint={checkpoint} />
    </div>
  );
}

export default function FollowupPage(props: PageProps<"/followup">) {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          ← Home Memory
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          What happened in the end?
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          One tap is enough. No sign-in or contact details needed.
        </p>
        <Suspense fallback={<p className="mt-8 text-sm text-zinc-500">Loading…</p>}>
          <FollowupContent searchParams={props.searchParams} />
        </Suspense>
      </div>
      <p className="mt-12 max-w-xs text-center text-xs text-zinc-500 dark:text-zinc-400">
        This is a prototype. It does not book services or contact anyone.
      </p>
    </main>
  );
}
