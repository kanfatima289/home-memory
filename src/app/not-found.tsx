import Link from "next/link";

export const metadata = {
  title: "Page not found | Home Memory",
};

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 dark:bg-black">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          The link may be old or mistyped. Nothing you saved has been lost.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/home"
            className="flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
          >
            Go to My plan
          </Link>
          <Link
            href="/"
            className="text-sm text-zinc-500 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Back to Home Memory
          </Link>
        </div>
      </div>
    </main>
  );
}
