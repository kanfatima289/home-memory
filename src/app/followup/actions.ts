"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { followups, suggestions } from "@/db/schema";
import {
  isFollowupOutcome,
  isSuggestionId,
  parseCheckpoint,
} from "@/lib/followup";

const INVALID_LINK_MESSAGE =
  "This follow-up link isn't valid, so nothing has been saved.";

const SAVE_ERROR = "We couldn't save that just now. Please try again.";

export type FollowupState = {
  status: "idle" | "done" | "error";
  message: string | null;
};

const errorState = (message: string): FollowupState => ({
  status: "error",
  message,
});

export async function saveFollowup(
  _previousState: FollowupState,
  formData: FormData,
): Promise<FollowupState> {
  void _previousState;

  const suggestionId = formData.get("suggestionId");
  const checkpointValue = formData.get("checkpoint");
  const outcome = formData.get("outcome");

  if (typeof suggestionId !== "string" || !isSuggestionId(suggestionId)) {
    return errorState(INVALID_LINK_MESSAGE);
  }

  if (typeof checkpointValue !== "string") {
    return errorState(INVALID_LINK_MESSAGE);
  }

  const checkpoint = parseCheckpoint(checkpointValue);

  if (!checkpoint) {
    return errorState(INVALID_LINK_MESSAGE);
  }

  if (typeof outcome !== "string" || !isFollowupOutcome(outcome)) {
    return errorState(SAVE_ERROR);
  }

  try {
    const [suggestion] = await db
      .select({ id: suggestions.id, sessionId: suggestions.sessionId })
      .from(suggestions)
      .where(eq(suggestions.id, suggestionId))
      .limit(1);

    if (!suggestion) {
      return errorState(INVALID_LINK_MESSAGE);
    }

    await db
      .insert(followups)
      .values({
        sessionId: suggestion.sessionId,
        suggestionId: suggestion.id,
        outcome,
        checkpoint,
      })
      .onConflictDoUpdate({
        target: [followups.suggestionId, followups.checkpoint],
        set: { outcome, createdAt: new Date() },
      });
  } catch {
    return errorState(SAVE_ERROR);
  }

  return { status: "done", message: null };
}
