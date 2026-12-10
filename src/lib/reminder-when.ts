export const WHEN_OPTIONS = [
  { value: "evening", label: "This evening" },
  { value: "tomorrow", label: "Tomorrow morning" },
  { value: "weekend", label: "This weekend" },
  { value: "date", label: "Pick a date" },
] as const;

export type ReminderChoice = (typeof WHEN_OPTIONS)[number]["value"];

export function isReminderChoice(value: string): value is ReminderChoice {
  return WHEN_OPTIONS.some((option) => option.value === value);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function startOfUtcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function dueInDaysFromNow(date: Date, now: Date = new Date()): number {
  return Math.round(
    (startOfUtcDay(date) - startOfUtcDay(now)) / 86_400_000,
  );
}

// The browser sends the exact instant plus its UTC offset, so the stored text
// is the customer's own wall-clock time, not the server's.
export function formatDueLabel(date: Date, offsetMinutes: number): string {
  const local = new Date(date.getTime() - offsetMinutes * 60_000);
  const hours24 = local.getUTCHours();
  const suffix = hours24 >= 12 ? "pm" : "am";
  const hours = hours24 % 12 || 12;
  const minutes = String(local.getUTCMinutes()).padStart(2, "0");

  return `${WEEKDAYS[local.getUTCDay()]} ${local.getUTCDate()} ${
    MONTHS[local.getUTCMonth()]
  } ${local.getUTCFullYear()} at ${hours}:${minutes} ${suffix}`;
}

export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// The four choices are resolved in the customer's own local time. The exact
// instant is what the server stores; it never guesses a timezone.
export function resolveWhen(
  choice: ReminderChoice,
  dateValue: string,
  now: Date = new Date(),
): Date | null {
  if (choice === "evening") {
    const when = new Date(now);
    when.setHours(19, 0, 0, 0);
    if (when <= now) {
      when.setDate(when.getDate() + 1);
    }
    return when;
  }

  if (choice === "tomorrow") {
    const when = new Date(now);
    when.setDate(when.getDate() + 1);
    when.setHours(9, 0, 0, 0);
    return when;
  }

  if (choice === "weekend") {
    const when = new Date(now);
    const daysUntilSaturday = (6 - when.getDay() + 7) % 7;
    when.setDate(when.getDate() + daysUntilSaturday);
    when.setHours(10, 0, 0, 0);
    if (when <= now) {
      when.setDate(when.getDate() + 7);
    }
    return when;
  }

  if (!dateValue) {
    return null;
  }

  const picked = new Date(dateValue);
  return Number.isNaN(picked.getTime()) ? null : picked;
}
