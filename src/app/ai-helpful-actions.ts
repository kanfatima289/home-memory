"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { feedback, problems, suggestions } from "@/db/schema";
import {
  isAiHelpfulValue,
  type AiHelpfulState,
} from "@/lib/ai-feedback";
import { getSessionId } from "@/lib/session";

const SAVE_ERROR = "We couldn't save that just now. Please try again.";

// One vote per card or answer. The partial unique indexes on feedback make a
// second tap update the same row, so the vote follows the item across pages.
export async function answerAiHelpful(
  _previousState: AiHelpfulState,
  formData: FormData,
): Promise<AiHelpfulState> {
  void _previousState;

  const sessionId = await getSessionId();

  if (!sessionId) {
    redirect("/start");
  }

  const suggestionId = formData.get("suggestionId");
  const problemId = formData.get("problemId");
  const value = formData.get("value");

  if (typeof value !== "string" || !isAiHelpfulValue(value)) {
    return { value: null, error: SAVE_ERROR };
  }

  const suggestionValue =
    typeof suggestionId === "string" && suggestionId.length > 0
      ? suggestionId
      : null;
  const problemValue =
    typeof problemId === "string" && problemId.length > 0 ? problemId : null;

  if ((suggestionValue === null) === (problemValue === null)) {
    return { value: null, error: SAVE_ERROR };
  }

  try {
    if (suggestionValue) {
      const [item] = await db
        .select({ id: suggestions.id })
        .from(suggestions)
        .where(
          and(
            eq(suggestions.id, suggestionValue),
            eq(suggestions.sessionId, sessionId),
          ),
        )
        .limit(1);

      if (!item) {
        return { value: null, error: SAVE_ERROR };
      }

      await db
        .insert(feedback)
        .values({
          sessionId,
          suggestionId: item.id,
          kind: "ai_helpful",
          value,
        })
        .onConflictDoUpdate({
          target: feedback.suggestionId,
          targetWhere: sql`${feedback.kind} = 'ai_helpful' and ${feedback.suggestionId} is not null`,
          set: { value },
        });
    } else {
      const id = problemValue;

      if (!id) {
        return { value: null, error: SAVE_ERROR };
      }

      const [item] = await db
        .select({ id: problems.id })
        .from(problems)
        .where(
          and(eq(problems.id, id), eq(problems.sessionId, sessionId)),
        )
        .limit(1);

      if (!item) {
        return { value: null, error: SAVE_ERROR };
      }

      await db
        .insert(feedback)
        .values({
          sessionId,
          problemId: item.id,
          kind: "ai_helpful",
          value,
        })
        .onConflictDoUpdate({
          target: feedback.problemId,
          targetWhere: sql`${feedback.kind} = 'ai_helpful' and ${feedback.problemId} is not null`,
          set: { value },
        });
    }
  } catch {
    return { value: null, error: SAVE_ERROR };
  }

  revalidatePath("/home");
  revalidatePath("/reminders");

  return { value, error: null };
}
