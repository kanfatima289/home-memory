import { and, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { previewResponses, suggestions } from "@/db/schema";

// Pages the preview may return to. Anything else goes to My plan.
export const PREVIEW_RETURN_PATHS = ["/home", "/wrong", "/reminders"] as const;

export function previewReturnPath(value: string | null | undefined): string {
  return typeof value === "string" &&
    (PREVIEW_RETURN_PATHS as readonly string[]).includes(value)
    ? value
    : "/home";
}

export const WOULD_WANT_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "maybe", label: "Maybe" },
  { value: "no", label: "No" },
] as const;

export const CHANNEL_OPTIONS = [
  { value: "notification", label: "Notification on my phone" },
  { value: "widget", label: "A widget on my home screen" },
  { value: "calendar", label: "Calendar only" },
  { value: "none", label: "None of these" },
] as const;

export const REACTION_OPTIONS = [
  { value: "tap", label: "Tap it" },
  { value: "ignore", label: "See it but ignore it" },
  { value: "turn_off", label: "Turn them off" },
  { value: "depends", label: "Depends" },
] as const;

// The preview is shown once per session: right after the first saved reminder.
// The marker is written by the preview page itself (markPreviewSeen), so a page
// that fails to load does not use up the customer's one preview.
export async function firstPreviewHref(
  sessionId: string,
  suggestionId: string,
  from: string,
): Promise<string | null> {
  try {
    const [existing] = await db
      .select({ total: count() })
      .from(previewResponses)
      .where(eq(previewResponses.sessionId, sessionId));

    if ((existing?.total ?? 0) > 0) {
      return null;
    }
  } catch (error) {
    // Log the real reason without any customer text or secrets.
    console.error("[preview] could not check the preview marker", error);
    return null;
  }

  return `/preview?reminder=${encodeURIComponent(
    suggestionId,
  )}&from=${encodeURIComponent(from)}`;
}

// The most recent reminder the customer saved, for the always-available links.
export async function latestSavedReminderHref(
  sessionId: string,
  from: string,
): Promise<string | null> {
  try {
    const [reminder] = await db
      .select({ id: suggestions.id })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.sessionId, sessionId),
          eq(suggestions.status, "saved"),
        ),
      )
      .orderBy(desc(suggestions.createdAt))
      .limit(1);

    return reminder
      ? `/preview?reminder=${encodeURIComponent(
          reminder.id,
        )}&from=${encodeURIComponent(from)}`
      : null;
  } catch (error) {
    console.error("[preview] could not find the latest saved reminder", error);
    return null;
  }
}
