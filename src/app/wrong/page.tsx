import Link from "next/link";
import { ProblemForm } from "./problem-form";

export const metadata = {
  title: "Something's wrong | Home Memory",
};

export default function WrongPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-2xl">
        <Link
          href="/"
          className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          ← Home Memory
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Something&apos;s wrong
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Tell us what&apos;s happening. We&apos;ll suggest what you can safely
          check and what a proper fix usually includes.
        </p>
      </div>

      <div className="mt-8 w-full max-w-2xl">
        <ProblemForm />
      </div>

      <p className="mt-12 max-w-xl text-center text-xs text-zinc-500 dark:text-zinc-400">
        This is a prototype. It does not book services or contact anyone.
      </p>
    </main>
  );
}
