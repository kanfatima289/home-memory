import type { CalendarEvent } from "./ics";

export type TodoReminderEventInput = {
  suggestionId: string;
  category: string;
  readyBrief: string;
  customerWords: string;
  start: Date;
  siteUrl: string;
};

// The calendar file belongs to the customer. It names no company, has no logo
// or price, and only points back to this app's own follow-up page.
export function buildTodoReminderEvent(
  input: TodoReminderEventInput,
): CalendarEvent {
  const start = input.start;
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const siteUrl = input.siteUrl.replace(/\/+$/, "");
  const followup = `${siteUrl}/followup?s=${encodeURIComponent(
    input.suggestionId,
  )}&c=30`;

  const description = [
    "Your ready brief:",
    ...input.readyBrief
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => `- ${line}`),
    "",
    `In your words: ${input.customerWords}`,
    "",
    "Open the app you used before and book it",
    "",
    followup,
  ].join("\n");

  return {
    uid: `${input.suggestionId}-todo@home-memory`,
    start,
    end,
    title: `Book a ${input.category} service`,
    description,
  };
}
