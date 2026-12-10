"use client";

import {
  googleCalendarUrl,
  outlookCalendarUrl,
} from "@/lib/calendar-links";
import { buildIcs, type CalendarEvent } from "@/lib/ics";

const PRIMARY_CLASS =
  "inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]";

const SECONDARY_CLASS =
  "inline-flex h-10 items-center rounded-full border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800";

export function CalendarButtons({
  event,
  downloadEvents,
  fileName,
  followupUrl,
  onDownload,
}: {
  // The event shown in the Google and Outlook links.
  event: CalendarEvent;
  // Everything written to the downloaded file (it may include check-ins).
  downloadEvents: CalendarEvent[];
  fileName: string;
  followupUrl: string;
  // Called only for the file download, so existing counts stay accurate.
  onDownload?: () => void;
}) {
  function downloadFile() {
    onDownload?.();

    const ics = buildIcs(downloadEvents);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={googleCalendarUrl(event, followupUrl)}
        target="_blank"
        rel="noopener noreferrer"
        className={PRIMARY_CLASS}
      >
        Google Calendar
      </a>
      <a
        href={outlookCalendarUrl(event, followupUrl)}
        target="_blank"
        rel="noopener noreferrer"
        className={PRIMARY_CLASS}
      >
        Outlook
      </a>
      <button type="button" onClick={downloadFile} className={SECONDARY_CLASS}>
        Apple or other (download file)
      </button>
    </div>
  );
}
