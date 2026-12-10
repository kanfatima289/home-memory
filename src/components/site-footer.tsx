"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isTabBarHidden } from "@/lib/tab-bar";

// Pinned to the bottom on every page. On phones it sits just above the tab bar;
// on wider screens, and wherever the tab bar is hidden, it sits at the edge.
export function SiteFooter() {
  const pathname = usePathname();
  const aboveTabBar = !isTabBarHidden(pathname);

  return (
    <footer
      className={`site-footer fixed inset-x-0 z-30 border-t border-zinc-200 bg-zinc-50/95 px-4 py-2 text-xs text-zinc-500 backdrop-blur sm:bottom-0 dark:border-zinc-800 dark:bg-black/95 dark:text-zinc-400 ${
        aboveTabBar ? "bottom-16" : "bottom-0"
      }`}
    >
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center">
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
