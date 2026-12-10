import Link from "next/link";

export const metadata = {
  title: "Thank you | Home Memory",
};

export default function ThanksPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-md">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
            Thank you for your feedback
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Your rating was saved for this browser.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/start"
              className="flex h-12 items-center justify-center rounded-full bg-foreground px-6 text-base font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
            >
              Rate another job
            </Link>
            <Link
              href="/home"
              className="flex h-12 items-center justify-center rounded-full border border-zinc-300 px-6 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Go to My plan
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
