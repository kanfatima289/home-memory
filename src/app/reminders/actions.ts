"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { calendarDownloads, suggestions } from "@/db/schema";
import { getSessionId } from "@/lib/session";

export async function recordCalendarDownload(input: {
  suggestionId: string;
  withFollowups: boolean;
}): Promise<void> {
  const sessionId = await getSessionId();

  if (!sessionId || typeof input.suggestionId !== "string") {
    return;
  }

  try {
    const [suggestion] = await db
      .select({ id: suggestions.id })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, input.suggestionId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);

    if (!suggestion) {
      return;
    }

    await db.insert(calendarDownloads).values({
      sessionId,
      suggestionId: suggestion.id,
      withFollowups: input.withFollowups === true,
    });
  } catch {
    // Counting a download must never stop the file from downloading.
  }
}

export type RemoveReminderState = {
  error: string | null;
};

export async function removeSavedReminder(
  _previousState: RemoveReminderState,
  formData: FormData,
): Promise<RemoveReminderState> {
  void _previousState;

  const sessionId = await getSessionId();

  if (!sessionId) {
    return { error: "We couldn't remove that just now. Please try again." };
  }

  const suggestionId = formData.get("suggestionId");

  if (typeof suggestionId !== "string") {
    return { error: "That reminder couldn't be removed." };
  }

  try {
    const [existing] = await db
      .select({ source: suggestions.source })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, suggestionId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);

    // Plan reminders go back to "shown" so the plan can replace them. A
    // to-do reminder goes back to the to-do list, without its reminder time.
    // Any other customer reminder is marked not needed, so it disappears from
    // My Home and My reminders instead of lingering as an orphan.
    const backToShown =
      existing?.source === "plan" || existing?.source === "todo";

    await db
      .update(suggestions)
      .set({
        status: backToShown ? "shown" : "not_needed",
        snoozedUntil: null,
        ...(existing?.source === "todo"
          ? { dueAt: null, reminderChoice: null }
          : {}),
      })
      .where(
        and(
          eq(suggestions.id, suggestionId),
          eq(suggestions.sessionId, sessionId),
          eq(suggestions.status, "saved"),
        ),
      );
  } catch {
    return { error: "We couldn't remove that just now. Please try again." };
  }

  revalidatePath("/reminders");
  revalidatePath("/home");

  return { error: null };
}
