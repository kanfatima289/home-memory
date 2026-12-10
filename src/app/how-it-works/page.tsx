export const metadata = {
  title: "How Home Memory uses AI | Home Memory",
  description:
    "What the AI reads, what it does, and what it never does in Home Memory.",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        {title}
      </h2>
      <div className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
        {children}
      </div>
    </section>
  );
}

export default function HowItWorksPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <div className="w-full max-w-2xl">
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          How Home Memory uses AI
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          A short, plain explanation of what the AI sees and does here.
        </p>

        <div className="mt-8 flex flex-col gap-4">
          <Section title="What the AI reads">
            <p>
              Only what you type: your notes about a job, a problem you
              describe, or something you want to sort out at home, plus the
              service category and month you choose.
            </p>
            <p className="mt-2">
              It never reads your name, phone number, address, email, invoices,
              screenshots or calendar.
            </p>
          </Section>

          <Section title="What it does">
            <p>
              It suggests what may be due next, explains what you can safely
              check and what a proper fix usually includes, and writes a short
              brief for each suggestion.
            </p>
            <p className="mt-2">
              Its timing is general public guidance only, so it can be wrong.
              Every date carries a confidence level, and when unsure we say to
              ask your pro.
            </p>
          </Section>

          <Section title="What it never does">
            <ul className="list-disc space-y-1 pl-5">
              <li>It never books anything.</li>
              <li>It never contacts a company, professional or anyone else.</li>
              <li>It never sees your name or address.</li>
              <li>It never sends you notifications. The preview only shows how they could look.</li>
              <li>It never guarantees a date.</li>
            </ul>
          </Section>

          <Section title="Keep this handy">
            <p>
              On your phone, open the browser menu and choose &ldquo;Add to Home
              Screen&rdquo;.
            </p>
          </Section>
        </div>

        <p className="mt-8 text-xs text-zinc-500 dark:text-zinc-400">
          General guidance, not a booking or a promise.
        </p>
      </div>
    </main>
  );
}
