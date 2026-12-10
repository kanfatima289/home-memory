export type CalendarEvent = {
  uid: string;
  title: string;
  description: string;
} & ({ date: Date } | { start: Date; end: Date });

export type FollowupCheckpoint = 30 | 60 | 90;

const encoder = new TextEncoder();

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function addDays(date: Date, days: number): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days),
  );
}

export function formatIcsDate(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}`;
}

export function formatIcsTimestamp(date: Date): string {
  return `${formatIcsDate(date)}T${pad(date.getUTCHours())}${pad(
    date.getUTCMinutes(),
  )}${pad(date.getUTCSeconds())}Z`;
}

export function formatHumanDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll(/\r\n|\r|\n/g, "\\n");
}

function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) {
    return line;
  }

  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  let limit = 75;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;

    if (currentBytes + charBytes > limit) {
      parts.push(current);
      current = char;
      currentBytes = charBytes;
      limit = 74;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }

  parts.push(current);

  return parts[0] + parts.slice(1).map((part) => `\r\n ${part}`).join("");
}

export function followupUrl(
  siteUrl: string,
  suggestionId: string,
  checkpoint: FollowupCheckpoint,
): string {
  const base = siteUrl.replace(/\/+$/, "");
  return `${base}/followup?s=${encodeURIComponent(
    suggestionId,
  )}&c=${checkpoint}`;
}

export function followupLine(
  siteUrl: string,
  suggestionId: string,
  checkpoint: FollowupCheckpoint,
): string {
  return `After this date, tell us what happened (one tap): ${followupUrl(
    siteUrl,
    suggestionId,
    checkpoint,
  )}`;
}

export function buildIcs(events: CalendarEvent[], now = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Home Memory//Reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const event of events) {
    lines.push("BEGIN:VEVENT", `UID:${event.uid}`, `DTSTAMP:${formatIcsTimestamp(now)}`);

    if ("date" in event) {
      lines.push(
        `DTSTART;VALUE=DATE:${formatIcsDate(event.date)}`,
        `DTEND;VALUE=DATE:${formatIcsDate(addDays(event.date, 1))}`,
      );
    } else {
      lines.push(
        `DTSTART:${formatIcsTimestamp(event.start)}`,
        `DTEND:${formatIcsTimestamp(event.end)}`,
      );
    }

    lines.push(
      `SUMMARY:${escapeIcsText(event.title)}`,
      `DESCRIPTION:${escapeIcsText(event.description)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");

  return lines.map(foldLine).join("\r\n") + "\r\n";
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function calendarFileName(title: string, suggestionId: string): string {
  const slug = slugify(title) || "reminder";
  return `${slug}-${suggestionId.slice(0, 8)}.ics`;
}
