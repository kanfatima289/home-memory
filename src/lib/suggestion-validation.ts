import { isServiceCategory } from "./categories";
import { hasBannedContent } from "./content-guard";
import { monthLabel } from "./month-label";

// The AI plan shows at most 3 suggestions. Reminders the customer sets
// themselves are not part of that limit and only have a sanity cap.
export const MAX_REMINDERS = 3;
export const MAX_CUSTOM_REMINDERS = 20;
export const CUSTOM_REMINDER_LIMIT_MESSAGE =
  "You have a lot of reminders saved. Remove one from My reminders, then try again.";
export const GUIDANCE_NOTE =
  "General guidance, not a booking or a promise. Ask your pro if you're unsure.";

export type Confidence = "High" | "Medium" | "Low";

const CONFIDENCE_VALUES: Confidence[] = ["High", "Medium", "Low"];

export type ReminderDebrief = {
  id: string;
  category: string;
  doneMonth: string;
  proPointedOut: string | null;
  leftUndone: string | null;
  noticed: string | null;
};

export type ValidatedReminder = {
  category: string;
  title: string;
  dueText: string;
  dueInDays: number;
  confidence: Confidence;
  reasonQuote: string;
  readyBrief: string;
  debriefId: string | null;
};

function text(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0 || trimmed.length > maxLength) {
    return null;
  }

  return trimmed;
}

function normalize(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function containsQuote(source: string | null, quote: string): boolean {
  if (!source) {
    return false;
  }

  return normalize(source).includes(normalize(quote));
}

function noteFields(debrief: ReminderDebrief): (string | null)[] {
  return [debrief.proPointedOut, debrief.leftUndone, debrief.noticed];
}

// The category and month the customer chose, in a form the AI can quote when
// they left all three note boxes empty.
export function selectionQuote(debrief: ReminderDebrief): string {
  return `${debrief.category}, ${monthLabel(debrief.doneMonth)}`;
}

// A quote must be long enough to be a real quote: 12+ characters and 2+ words.
export function isUsableQuote(quote: string): boolean {
  const normalized = normalize(quote);
  const words = normalized.split(" ").filter(Boolean);

  return normalized.length >= 12 && words.length >= 2;
}

function readReadyBrief(value: unknown): string | null {
  if (!Array.isArray(value) || value.length < 3 || value.length > 5) {
    return null;
  }

  const lines: string[] = [];

  for (const line of value) {
    const trimmed = text(line, 200);
    if (!trimmed) {
      return null;
    }
    lines.push(trimmed);
  }

  return lines.join("\n");
}

function readConfidence(value: unknown): Confidence | null {
  return typeof value === "string" &&
    (CONFIDENCE_VALUES as string[]).includes(value)
    ? (value as Confidence)
    : null;
}

function readReminder(
  raw: unknown,
  debriefs: ReminderDebrief[],
): ValidatedReminder | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }

  const record = raw as Record<string, unknown>;

  const category = text(record.category, 60);
  const title = text(record.title, 120);
  const rawDueText = text(record.due_text, 120);
  const dueText = rawDueText?.replace(/^due[\s:,-]*/i, "").trim() || null;
  const reasonQuote = text(record.reason_quote, 200);
  const confidence = readConfidence(record.confidence);
  const readyBrief = readReadyBrief(record.ready_brief);
  const dueInDays = record.due_in_days;

  if (
    !category ||
    !title ||
    !dueText ||
    !reasonQuote ||
    !confidence ||
    !readyBrief
  ) {
    return null;
  }

  if (!isServiceCategory(category)) {
    return null;
  }

  if (
    hasBannedContent(category) ||
    hasBannedContent(title) ||
    hasBannedContent(dueText) ||
    hasBannedContent(reasonQuote) ||
    readyBrief.split("\n").some(hasBannedContent)
  ) {
    return null;
  }

  if (
    typeof dueInDays !== "number" ||
    !Number.isInteger(dueInDays) ||
    dueInDays < 0 ||
    dueInDays > 90
  ) {
    return null;
  }

  if (!isUsableQuote(reasonQuote)) {
    return null;
  }

  const sources = quoteSources(debriefs);

  if (!sources.some((source) => containsQuote(source.text, reasonQuote))) {
    return null;
  }

  const matchingDebriefIds = new Set(
    sources
      .filter((source) => containsQuote(source.text, reasonQuote))
      .map((source) => source.debriefId),
  );

  return {
    category,
    title,
    dueText,
    dueInDays,
    confidence,
    reasonQuote,
    readyBrief,
    debriefId:
      matchingDebriefIds.size === 1 ? [...matchingDebriefIds][0] : null,
  };
}

type QuoteSource = { text: string; debriefId: string };

// A debrief with no notes still has something real to quote: the category and
// month the customer chose. Notes, when present, remain the only source.
function quoteSources(debriefs: ReminderDebrief[]): QuoteSource[] {
  return debriefs.flatMap((debrief) => {
    const notes = noteFields(debrief).filter(
      (source): source is string =>
        typeof source === "string" && source.trim().length > 0,
    );

    return notes.length > 0
      ? notes.map((text) => ({ text, debriefId: debrief.id }))
      : [{ text: selectionQuote(debrief), debriefId: debrief.id }];
  });
}

function hasPassingQuote(
  raw: unknown,
  debriefs: ReminderDebrief[],
): boolean {
  if (typeof raw !== "object" || raw === null) {
    return false;
  }

  const quote = text(
    (raw as Record<string, unknown>).reason_quote,
    200,
  );

  if (!quote || !isUsableQuote(quote)) {
    return false;
  }

  return quoteSources(debriefs).some((source) =>
    containsQuote(source.text, quote),
  );
}

export type ReminderValidationResult = {
  reminders: ValidatedReminder[];
  returned: number;
  quotePassed: number;
};

export function validateReminders(
  raw: unknown,
  debriefs: ReminderDebrief[],
): ReminderValidationResult {
  const list =
    Array.isArray(raw)
      ? raw
      : typeof raw === "object" &&
          raw !== null &&
          Array.isArray((raw as Record<string, unknown>).reminders)
        ? ((raw as Record<string, unknown>).reminders as unknown[])
        : [];

  let quotePassed = 0;

  for (const item of list) {
    if (hasPassingQuote(item, debriefs)) {
      quotePassed += 1;
    }
  }

  const reminders: ValidatedReminder[] = [];

  for (const item of list) {
    const reminder = readReminder(item, debriefs);
    if (reminder) {
      reminders.push(reminder);
    }
    if (reminders.length === MAX_REMINDERS) {
      break;
    }
  }

  return { reminders, returned: list.length, quotePassed };
}
