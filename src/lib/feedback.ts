export const WOULD_ACT_OPTIONS = [
  { value: "book_urban_company", label: "Book through the same company" },
  { value: "call_local", label: "Call someone local" },
  { value: "do_it_myself", label: "Do it myself" },
  { value: "ignore_it", label: "Ignore it" },
] as const;

export type WouldActValue = (typeof WOULD_ACT_OPTIONS)[number]["value"];

const WOULD_ACT_VALUES = WOULD_ACT_OPTIONS.map((option) => option.value) as string[];

export function isWouldActValue(value: string): value is WouldActValue {
  return WOULD_ACT_VALUES.includes(value);
}

export const SNOOZE_DAYS = 14;

export function snoozedUntilDate(): Date {
  return new Date(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000);
}

export function formatSnoozedUntil(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}
