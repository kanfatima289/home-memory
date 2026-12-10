"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { previewResponses, suggestions } from "@/db/schema";
import { PERSONAL_DATA_MESSAGE, hasPersonalData } from "@/lib/personal-data";
import {
  CHANNEL_OPTIONS,
  REACTION_OPTIONS,
  WOULD_WANT_OPTIONS,
} from "@/lib/preview";
import { getSessionId } from "@/lib/session";

export type PreviewState = {
  error: string | null;
  saved: boolean;
};

const MAX_NOTE_LENGTH = 1000;
const SAVE_ERROR = "We couldn't save that just now. Please try again.";
const NOT_FOUND_ERROR = "We couldn't find that reminder. Please try again.";

type Option = { value: string };

function readOption(options: readonly Option[], value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: true, value: null } as const;
  }

  if (!options.some((option) => option.value === value)) {
    return { ok: false, value: null } as const;
  }

  return { ok: true, value } as const;
}

export async function markPreviewSeen(suggestionId: string): Promise<void> {
  const sessionId = await getSessionId();

  if (
    !sessionId ||
    typeof suggestionId !== "string" ||
    suggestionId.length === 0
  ) {
    return;
  }

  try {
    const [reminder] = await db
      .select({ id: suggestions.id })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, suggestionId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);

    if (!reminder) {
      return;
    }

    await db
      .insert(previewResponses)
      .values({ sessionId, suggestionId: reminder.id })
      .onConflictDoNothing();
  } catch (error) {
    console.error("[preview] could not record that the preview was seen", error);
  }
}

export async function savePreviewResponse(
  _previousState: PreviewState,
  formData: FormData,
): Promise<PreviewState> {
  void _previousState;

  const sessionId = await getSessionId();

  if (!sessionId) {
    return { error: NOT_FOUND_ERROR, saved: false };
  }

  const suggestionId = formData.get("suggestionId");

  if (typeof suggestionId !== "string" || suggestionId.length === 0) {
    return { error: NOT_FOUND_ERROR, saved: false };
  }

  const wouldWant = readOption(WOULD_WANT_OPTIONS, formData.get("wouldWant"));
  const channel = readOption(CHANNEL_OPTIONS, formData.get("channel"));
  const reaction = readOption(REACTION_OPTIONS, formData.get("reaction"));

  if (!wouldWant.ok || !channel.ok || !reaction.ok) {
    return { error: SAVE_ERROR, saved: false };
  }

  const rawNote = formData.get("note");
  const note = typeof rawNote === "string" ? rawNote.trim() : "";

  if (note.length > MAX_NOTE_LENGTH) {
    return {
      error: `Please keep your note under ${MAX_NOTE_LENGTH} characters.`,
      saved: false,
    };
  }

  if (hasPersonalData(note)) {
    return { error: PERSONAL_DATA_MESSAGE, saved: false };
  }

  try {
    const [reminder] = await db
      .select({ id: suggestions.id })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, suggestionId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);

    if (!reminder) {
      return { error: NOT_FOUND_ERROR, saved: false };
    }

    const answers = {
      wouldWant: wouldWant.value as "yes" | "maybe" | "no" | null,
      channel: channel.value as
        | "notification"
        | "widget"
        | "calendar"
        | "none"
        | null,
      reaction: reaction.value as
        | "tap"
        | "ignore"
        | "turn_off"
        | "depends"
        | null,
      note: note || null,
    };

    await db
      .insert(previewResponses)
      .values({ sessionId, suggestionId, ...answers })
      .onConflictDoUpdate({
        target: [previewResponses.sessionId, previewResponses.suggestionId],
        set: answers,
      });
  } catch {
    return { error: SAVE_ERROR, saved: false };
  }

  return { error: null, saved: true };
}
