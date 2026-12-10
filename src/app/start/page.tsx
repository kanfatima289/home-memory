import Link from "next/link";
import { RatingForm } from "./rating-form";

export const metadata = {
  title: "Rate your service | Home Memory",
};

export default function StartPage() {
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
          Rate your service
        </h1>
        <p className="mt-2 mb-8 text-zinc-600 dark:text-zinc-400">
          Tell us how the job went. It takes a few seconds.
        </p>
      </div>
      <RatingForm />
    </main>
  );
}
