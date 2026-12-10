"use server";

import { and, eq, gte, isNotNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { debriefs, lowRatingFeedback } from "@/db/schema";
import {
  MAX_LOW_RATING_NOTE_LENGTH,
  isLowRatingReason,
} from "@/lib/low-rating";
import {
  PERSONAL_DATA_MESSAGE,
  hasPersonalData,
} from "@/lib/personal-data";
import { getSessionId } from "@/lib/session";

export type LowRatingState = {
  error: string | null;
  saved: boolean;
};

const SAVE_ERROR = "We couldn't save that just now. Please try again.";
const NOT_FOUND_ERROR =
  "We couldn't find that rating just now. Please rate the job again.";

// Stores the optional reasons and note against the exact low-rated job, but
// only when that job belongs to this browser session and really is 1-3 stars.
export async function saveLowRatingFeedback(
  _previousState: LowRatingState,
  formData: FormData,
): Promise<LowRatingState> {
  void _previousState;

  const sessionId = await getSessionId();

  if (!sessionId) {
    return { error: NOT_FOUND_ERROR, saved: false };
  }

  const debriefId = formData.get("debriefId");

  if (typeof debriefId !== "string" || debriefId.length === 0) {
    return { error: NOT_FOUND_ERROR, saved: false };
  }

  const rawReasons = formData
    .getAll("reasons")
    .filter((value): value is string => typeof value === "string");

  if (!rawReasons.every(isLowRatingReason)) {
    return { error: SAVE_ERROR, saved: false };
  }

  const reasons = [...new Set(rawReasons)];

  const rawNote = formData.get("note");
  const note = typeof rawNote === "string" ? rawNote.trim() : "";

  if (note.length > MAX_LOW_RATING_NOTE_LENGTH) {
    return {
      error: `Please keep your note under ${MAX_LOW_RATING_NOTE_LENGTH} characters.`,
      saved: false,
    };
  }

  if (hasPersonalData(note)) {
    return { error: PERSONAL_DATA_MESSAGE, saved: false };
  }

  try {
    const [job] = await db
      .select({ id: debriefs.id })
      .from(debriefs)
      .where(
        and(
          eq(debriefs.id, debriefId),
          eq(debriefs.sessionId, sessionId),
          isNotNull(debriefs.rating),
          gte(debriefs.rating, 1),
          lte(debriefs.rating, 3),
        ),
      )
      .limit(1);

    if (!job) {
      return { error: NOT_FOUND_ERROR, saved: false };
    }

    await db
      .insert(lowRatingFeedback)
      .values({
        sessionId,
        debriefId: job.id,
        reasons,
        note: note || null,
      })
      .onConflictDoUpdate({
        target: lowRatingFeedback.debriefId,
        set: { reasons, note: note || null },
      });
  } catch {
    return { error: SAVE_ERROR, saved: false };
  }

  return { error: null, saved: true };
}
