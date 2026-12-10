import {
  addDays,
  formatIcsDate,
  formatIcsTimestamp,
  type CalendarEvent,
} from "./ics";

// Links to Google Calendar and Outlook are only prefilled pages the customer
// saves themselves. Nothing is sent to either service from this app.
export const MAX_LINK_DESCRIPTION = 1500;

const OUTLOOK_COMPOSE =
  "https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rootPath=/calendar/view/month";

// Google and Outlook both accept long descriptions, but a very long URL can be
// cut off by the browser or the mail client that pastes it. When the text is
// too long, shorten the brief at a line or word boundary and keep the
// follow-up link, which is the one thing the customer needs later.
export function clampLinkDescription(
  description: string,
  followupUrl: string,
  max = MAX_LINK_DESCRIPTION,
): string {
  if (description.length <= max) {
    return description;
  }

  const urlIndex = description.lastIndexOf(followupUrl);
  const tailStart = urlIndex >= 0 ? description.lastIndexOf("\n", urlIndex) + 1 : -1;
  const tail = tailStart >= 0 ? description.slice(tailStart) : followupUrl;
  const head = description.slice(0, description.length - tail.length);
  const marker = "\n\n…";
  const budget = Math.max(0, max - tail.length - marker.length);
  let shortened = head.slice(0, budget);

  const lastBreak = Math.max(
    shortened.lastIndexOf("\n"),
    shortened.lastIndexOf(" "),
  );

  if (lastBreak > 0) {
    shortened = shortened.slice(0, lastBreak);
  }

  return `${shortened.trimEnd()}${marker}\n\n${tail}`;
}

function googleDates(event: CalendarEvent): string {
  if ("date" in event) {
    // All-day in Google is a date range whose end is exclusive.
    return `${formatIcsDate(event.date)}/${formatIcsDate(addDays(event.date, 1))}`;
  }

  return `${formatIcsTimestamp(event.start)}/${formatIcsTimestamp(event.end)}`;
}

export function googleCalendarUrl(
  event: CalendarEvent,
  followupUrl: string,
): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: googleDates(event),
    details: clampLinkDescription(event.description, followupUrl),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function outlookTimestamp(date: Date): string {
  // Outlook wants ISO 8601 without milliseconds, in UTC.
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function outlookDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function outlookCalendarUrl(
  event: CalendarEvent,
  followupUrl: string,
): string {
  const params = new URLSearchParams({
    subject: event.title,
    body: clampLinkDescription(event.description, followupUrl),
  });

  if ("date" in event) {
    params.set("startdt", outlookDate(event.date));
    params.set("enddt", outlookDate(addDays(event.date, 1)));
    params.set("allday", "true");
  } else {
    params.set("startdt", outlookTimestamp(event.start));
    params.set("enddt", outlookTimestamp(event.end));
  }

  return `${OUTLOOK_COMPOSE}&${params.toString()}`;
}
