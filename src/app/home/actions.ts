"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { feedback, suggestions } from "@/db/schema";
import { isWouldActValue, snoozedUntilDate } from "@/lib/feedback";
import { firstPreviewHref } from "@/lib/preview";
import { getSessionId } from "@/lib/session";
import { generateSuggestionsForSession } from "@/lib/suggestions";

// Returns the current session, or null when there is none. Actions answer with
// a friendly message instead of sending the customer to the rating screen.
async function currentSession(): Promise<string | null> {
  return getSessionId();
}

export type RefreshState = {
  error: string | null;
  message: string | null;
};

export async function refreshPlan(
  _previousState: RefreshState,
  _formData: FormData,
): Promise<RefreshState> {
  void _previousState;
  void _formData;

  const sessionId = await currentSession();

  if (!sessionId) {
    return {
      error: "We couldn't refresh your plan just now. Please try again.",
      message: null,
    };
  }

  let added: boolean;

  try {
    added = await generateSuggestionsForSession(sessionId);
  } catch {
    return {
      error: "We couldn't refresh your plan just now. Please try again.",
      message: null,
    };
  }

  revalidatePath("/home");

  return {
    error: null,
    message: added ? "Plan refreshed." : "Your plan is already up to date.",
  };
}

export type SuggestionActionState = {
  status: "saved" | "snoozed" | "not_needed" | "done" | null;
  error: string | null;
};

const STATUS_VALUES = ["saved", "snoozed", "not_needed"] as const;

type StatusValue = (typeof STATUS_VALUES)[number];

function isStatusValue(value: string): value is StatusValue {
  return (STATUS_VALUES as readonly string[]).includes(value);
}

export async function updateSuggestionStatus(
  _previousState: SuggestionActionState,
  formData: FormData,
): Promise<SuggestionActionState> {
  void _previousState;

  const sessionId = await currentSession();

  if (!sessionId) {
    return { status: null, error: "That reminder couldn't be found." };
  }

  const suggestionId = formData.get("suggestionId");
  const status = formData.get("status");

  if (
    typeof suggestionId !== "string" ||
    typeof status !== "string" ||
    !isStatusValue(status)
  ) {
    return { status: null, error: "That reminder couldn't be updated." };
  }

  let suggestion:
    | {
        id: string;
        status: "shown" | "saved" | "snoozed" | "not_needed" | "done";
      }
    | undefined;

  try {
    [suggestion] = await db
      .select({ id: suggestions.id, status: suggestions.status })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, suggestionId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);
  } catch {
    return { status: null, error: "We couldn't update that just now. Please try again." };
  }

  if (!suggestion) {
    return { status: null, error: "That reminder couldn't be found." };
  }

  if (suggestion.status !== "shown") {
    return { status: suggestion.status, error: null };
  }

  const snoozedUntil = status === "snoozed" ? snoozedUntilDate() : null;

  try {
    await db.batch([
      db
        .update(suggestions)
        .set({ status, snoozedUntil })
        .where(
          and(
            eq(suggestions.id, suggestionId),
            eq(suggestions.sessionId, sessionId),
          ),
        ),
      db.insert(feedback).values({
        sessionId,
        suggestionId,
        kind: status,
        value: status === "snoozed" ? "snoozed_2_weeks" : status,
      }),
    ]);
  } catch {
    return { status: null, error: "We couldn't update that just now. Please try again." };
  }

  revalidatePath("/home");
  revalidatePath("/reminders");

  if (status === "saved") {
    const href = await firstPreviewHref(sessionId, suggestionId, "/home");

    if (href) {
      redirect(href);
    }
  }

  return { status, error: null };
}

export type WouldActState = {
  answered: boolean;
  error: string | null;
};

export async function answerWouldAct(
  _previousState: WouldActState,
  formData: FormData,
): Promise<WouldActState> {
  void _previousState;

  const sessionId = await currentSession();

  if (!sessionId) {
    return { answered: false, error: "That reminder couldn't be found." };
  }

  const suggestionId = formData.get("suggestionId");
  const answer = formData.get("answer");

  if (
    typeof suggestionId !== "string" ||
    typeof answer !== "string" ||
    !isWouldActValue(answer)
  ) {
    return { answered: false, error: "Please choose one answer." };
  }

  try {
    const [suggestion] = await db
      .select({ id: suggestions.id, status: suggestions.status })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.id, suggestionId),
          eq(suggestions.sessionId, sessionId),
        ),
      )
      .limit(1);

    if (!suggestion || suggestion.status !== "saved") {
      return { answered: false, error: "That reminder couldn't be found." };
    }

    const [existing] = await db
      .select({ id: feedback.id })
      .from(feedback)
      .where(
        and(
          eq(feedback.sessionId, sessionId),
          eq(feedback.suggestionId, suggestionId),
          eq(feedback.kind, "would_act"),
        ),
      )
      .limit(1);

    if (existing) {
      return { answered: true, error: null };
    }

    await db.insert(feedback).values({
      sessionId,
      suggestionId,
      kind: "would_act",
      value: answer,
    });
  } catch {
    return { answered: false, error: "We couldn't save that just now. Please try again." };
  }

  revalidatePath("/home");

  return { answered: true, error: null };
}
