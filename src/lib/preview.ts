import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { previewResponses } from "@/db/schema";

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
// A row with no answers marks it as seen even when the customer skips.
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

    await db
      .insert(previewResponses)
      .values({ sessionId, suggestionId })
      .onConflictDoNothing();
  } catch {
    return null;
  }

  return `/preview?reminder=${encodeURIComponent(
    suggestionId,
  )}&from=${encodeURIComponent(from)}`;
}
