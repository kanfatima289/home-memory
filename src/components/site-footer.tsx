import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-12 w-full border-t border-zinc-200 px-6 py-6 dark:border-zinc-800">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
        <p>This is a prototype. It does not book services or contact anyone.</p>
        <Link
          href="/how-it-works"
          className="font-medium text-zinc-700 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
        >
          How Home Memory uses AI
        </Link>
      </div>
    </footer>
  );
}
