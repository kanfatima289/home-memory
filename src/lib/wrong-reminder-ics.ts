import type { CalendarEvent } from "./ics";

export type WrongReminderEventInput = {
  suggestionId: string;
  category: string;
  description: string;
  checks: string[];
  properFix: string[];
  start: Date;
  siteUrl: string;
};

export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.*?[.!?](?=\s|$)/);
  return (match ? match[0] : trimmed).trim();
}

// The calendar file belongs to the customer. It names no company, has no logo
// or price, and only points back to this app's own follow-up page.
export function buildWrongReminderEvent(
  input: WrongReminderEventInput,
): CalendarEvent {
  const start = input.start;
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const siteUrl = input.siteUrl.replace(/\/+$/, "");
  const followup = `${siteUrl}/followup?s=${encodeURIComponent(
    input.suggestionId,
  )}&c=30`;

  const description = [
    input.description,
    "",
    "What to check:",
    ...input.checks.map((check) => `- ${check}`),
    "",
    "What a proper fix usually includes:",
    ...input.properFix.map((fix) => `- ${fix}`),
    "",
    `When you book, tell them: ${firstSentence(input.description)}`,
    "",
    "Open the app you used before and book it",
    "",
    followup,
  ].join("\n");

  return {
    uid: `${input.suggestionId}-wrong@home-memory`,
    start,
    end,
    title: `Book a ${input.category} service`,
    description,
  };
}
