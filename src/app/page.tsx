import { and, count, eq, isNotNull } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { debriefs } from "@/db/schema";
import { getSessionId } from "@/lib/session";

function Landing() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 dark:bg-black">
      <h1 className="text-4xl font-semibold tracking-tight text-black sm:text-5xl dark:text-zinc-50">
        Home Memory
      </h1>
      <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
        Remember what your home needs next
      </p>
      <Link
        href="/start"
        className="mt-8 flex h-12 items-center rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        Start
      </Link>
      <Link
        href="/wrong"
        className="mt-4 text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
      >
        Something&apos;s wrong at home? →
      </Link>
      <p className="mt-10 max-w-xs text-center text-xs text-zinc-500 dark:text-zinc-400">
        On your phone, open the browser menu and choose &ldquo;Add to Home
        Screen&rdquo;.
      </p>
    </main>
  );
}

// Where a customer opening the site root lands:
// - a saved debrief sends them to My plan;
// - a session without a saved debrief (rated 1-3 stars, or left halfway) goes
//   to the rating screen;
// - a browser with no session yet sees the landing page first.
async function HomeGate() {
  const sessionId = await getSessionId();

  if (!sessionId) {
    return <Landing />;
  }

  const [saved] = await db
    .select({ total: count() })
    .from(debriefs)
    .where(
      and(eq(debriefs.sessionId, sessionId), isNotNull(debriefs.savedAt)),
    );

  if ((saved?.total ?? 0) > 0) {
    redirect("/home");
  }

  redirect("/start");
}

export default function Home() {
  return (
    <Suspense fallback={<Landing />}>
      <HomeGate />
    </Suspense>
  );
}
