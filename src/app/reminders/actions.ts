"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
    redirect("/start");
  }

  const suggestionId = formData.get("suggestionId");

  if (typeof suggestionId !== "string") {
    return { error: "That reminder couldn't be removed." };
  }

  try {
    await db
      .update(suggestions)
      .set({ status: "shown", snoozedUntil: null })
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
