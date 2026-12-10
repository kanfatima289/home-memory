"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/home",
    label: "My plan",
    icon: (
      <path d="M4 5h16M4 12h16M4 19h10" />
    ),
  },
  {
    href: "/reminders",
    label: "Reminders",
    icon: (
      <path d="M6 8a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 18a2 2 0 0 0 4 0" />
    ),
  },
  {
    href: "/wrong",
    label: "Something went wrong?",
    icon: (
      <path d="M12 3 2 21h20L12 3zM12 10v5M12 18h.01" />
    ),
  },
  {
    href: "/start",
    label: "Add a job",
    icon: (
      <path d="M12 5v14M5 12h14" />
    ),
  },
] as const;

// Only the rating and debrief screens hide the bar. Every other screen, including
// the thank-you page and follow-ups, keeps it so the customer can always leave.
const HIDDEN_PATHS = ["/start", "/start/debrief"];

function isHidden(pathname: string): boolean {
  return HIDDEN_PATHS.includes(pathname);
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavBar() {
  const pathname = usePathname();

  if (isHidden(pathname)) {
    return null;
  }

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur sm:sticky sm:top-0 sm:bottom-auto sm:border-t-0 sm:border-b dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <ul className="mx-auto flex w-full max-w-2xl items-stretch justify-between px-2 sm:justify-center sm:gap-2">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href);

          return (
            <li key={tab.href} className="flex-1 sm:flex-none">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 px-2 py-2 text-center text-xs font-medium transition-colors sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-4 sm:py-1.5 ${
                  active
                    ? "text-violet-800 sm:bg-violet-100 dark:text-violet-200 dark:sm:bg-violet-950"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 sm:h-4 sm:w-4"
                >
                  {tab.icon}
                </svg>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
