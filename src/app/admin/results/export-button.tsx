"use client";

import { EXPORT_TABLES } from "@/lib/export-tables";

export function ExportButton() {
  function downloadAll() {
    EXPORT_TABLES.forEach((table, index) => {
      window.setTimeout(() => {
        const link = document.createElement("a");
        link.href = `/admin/results/export?table=${table.value}`;
        link.download = "";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }, index * 400);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={downloadAll}
        className="h-11 self-start rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        Download all tables (CSV)
      </button>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Your browser may ask you to allow multiple downloads. Session ids are
        replaced by labels like S01, S02 in every file.
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {EXPORT_TABLES.map((table) => (
          <li key={table.value}>
            <a
              href={`/admin/results/export?table=${table.value}`}
              download
              className="text-zinc-700 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
            >
              {table.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
