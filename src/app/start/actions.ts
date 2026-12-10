"use server";

import { and, desc, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { debriefs, sessions } from "@/db/schema";
import { isServiceCategory } from "@/lib/categories";
import {
  PERSONAL_DATA_MESSAGE,
  hasPersonalData,
} from "@/lib/personal-data";
import { ensureSessionId, getSessionId } from "@/lib/session";
import {
  generateSuggestionsForSession,
  getSuggestionsForSession,
} from "@/lib/suggestions";

export type RatingState = {
  error: string | null;
};

const MAX_TEXT_LENGTH = 1000;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export async function saveRating(
  _previousState: RatingState,
  formData: FormData,
): Promise<RatingState> {
  void _previousState;

  const category = readText(formData, "category");
  const month = readText(formData, "month");
  const rating = Number(formData.get("rating"));

  if (!isServiceCategory(category)) {
    return { error: "Please choose the service you're rating." };
  }

  if (!MONTH_PATTERN.test(month) || month > currentMonth()) {
    return { error: "Please choose a valid past month and year." };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Please choose a rating from 1 to 5 stars." };
  }

  const sessionId = await ensureSessionId();

  try {
    await db.batch([
      db
        .insert(sessions)
        .values({
          id: sessionId,
          lastJobWentWell: rating >= 4,
          source: "rating",
        })
        .onConflictDoUpdate({
          target: sessions.id,
          set: { lastJobWentWell: rating >= 4, source: "rating" },
        }),
      db.insert(debriefs).values({
        sessionId,
        category,
        doneMonth: month,
        rating,
      }),
    ]);
  } catch {
    return {
      error: "We couldn't save your rating just now. Please try again.",
    };
  }

  if (rating >= 4) {
    redirect("/start/debrief");
  }

  redirect("/start/thanks");
}

export type DebriefState = {
  error: string | null;
};

export async function saveDebrief(
  _previousState: DebriefState,
  formData: FormData,
): Promise<DebriefState> {
  const sessionId = await getSessionId();

  if (!sessionId) {
    redirect("/home");
  }

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!session || !session.lastJobWentWell) {
    redirect("/home");
  }

  const [job] = await db
    .select({ id: debriefs.id })
    .from(debriefs)
    .where(
      and(eq(debriefs.sessionId, sessionId), isNull(debriefs.savedAt)),
    )
    .orderBy(desc(debriefs.createdAt))
    .limit(1);

  if (!job) {
    redirect("/home");
  }

  const proPointedOut = readText(formData, "proPointedOut");
  const leftUndone = readText(formData, "leftUndone");
  const noticed = readText(formData, "noticed");

  if (
    [proPointedOut, leftUndone, noticed].some(
      (value) => value.length > MAX_TEXT_LENGTH,
    )
  ) {
    return { error: `Please keep each answer under ${MAX_TEXT_LENGTH} characters.` };
  }

  if ([proPointedOut, leftUndone, noticed].some(hasPersonalData)) {
    return { error: PERSONAL_DATA_MESSAGE };
  }

  try {
    await db
      .update(debriefs)
      .set({
        proPointedOut: proPointedOut || null,
        leftUndone: leftUndone || null,
        noticed: noticed || null,
        savedAt: new Date(),
      })
      .where(eq(debriefs.id, job.id));
  } catch {
    return {
      error: "We couldn't save your debrief just now. Please try again.",
    };
  }

  let planReady = false;
  let planFailed = false;

  try {
    planReady = await generateSuggestionsForSession(session.id);
  } catch {
    // The debrief is saved. My plan shows a friendly message and a retry.
    planFailed = true;
  }

  // When all 3 plan slots are already taken by kept reminders, nothing new can
  // be added, but the plan itself is complete.
  if (!planReady && !planFailed) {
    try {
      planReady = (await getSuggestionsForSession(session.id)).length > 0;
    } catch {
      planReady = false;
    }
  }

  redirect(planReady ? "/home?plan=ready" : "/home?plan=failed");
}
