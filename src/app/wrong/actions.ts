"use server";

import { and, count, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { feedback, problems, sessions, suggestions } from "@/db/schema";
import {
  dueInDaysFromNow,
  formatDueLabel,
  isReminderChoice,
} from "@/lib/reminder-when";
import { ensureSessionId, getSessionId } from "@/lib/session";
import { recordAiRun } from "@/lib/ai-runs";
import {
  PERSONAL_DATA_MESSAGE,
  hasPersonalData,
} from "@/lib/personal-data";
import { firstPreviewHref } from "@/lib/preview";
import {
  DAILY_PROBLEM_LIMIT,
  MAX_DESCRIPTION_LENGTH,
  analyzeProblem,
  storedCheckIsUnsafe,
  storedCheckText,
  type ProblemAnalysis,
} from "@/lib/problem-analysis";
import {
  CUSTOM_REMINDER_LIMIT_MESSAGE,
  GUIDANCE_NOTE,
  MAX_CUSTOM_REMINDERS,
} from "@/lib/suggestion-validation";

const LIMIT_MESSAGE = `You've reached today's limit of ${DAILY_PROBLEM_LIMIT} checks. Please come back tomorrow. Your plan and reminders are still here.`;

const GENERIC_ERROR = "We couldn't look at that just now. Please try again.";

const SAVE_ERROR = "We couldn't save that reminder just now. Please try again.";

export type ProblemState = {
  status: "idle" | "error" | "success";
  message: string | null;
  limitReached: boolean;
  result: {
    problemId: string;
    description: string;
    category: string;
    checks: string[];
    properFix: string[];
    safetyNote: string | null;
  } | null;
};

const errorState = (message: string): ProblemState => ({
  status: "error",
  message,
  limitReached: false,
  result: null,
});

function toResult(
  analysis: ProblemAnalysis,
  problemId: string,
  description: string,
): ProblemState["result"] {
  return {
    problemId,
    description,
    category: analysis.category,
    checks: analysis.checks,
    properFix: analysis.properFix,
    safetyNote: analysis.safetyNote,
  };
}

export async function analyzeProblemAction(
  _previousState: ProblemState,
  formData: FormData,
): Promise<ProblemState> {
  void _previousState;

  const description = formData.get("description");

  if (typeof description !== "string" || description.trim().length === 0) {
    return errorState("Please describe the problem.");
  }

  const trimmed = description.trim();

  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return errorState(
      `Please keep your description under ${MAX_DESCRIPTION_LENGTH} characters.`,
    );
  }

  if (hasPersonalData(trimmed)) {
    return errorState(PERSONAL_DATA_MESSAGE);
  }

  const sessionId = await ensureSessionId();

  let usedToday: number;

  try {
    await db
      .insert(sessions)
      .values({ id: sessionId, source: "wrong" })
      .onConflictDoNothing({ target: sessions.id });

    const [used] = await db
      .select({ total: count() })
      .from(problems)
      .where(
        and(
          eq(problems.sessionId, sessionId),
          gte(problems.createdAt, sql`date_trunc('day', now())`),
        ),
      );

    usedToday = used?.total ?? 0;
  } catch {
    return errorState(GENERIC_ERROR);
  }

  if (usedToday >= DAILY_PROBLEM_LIMIT) {
    return {
      status: "error",
      message: LIMIT_MESSAGE,
      limitReached: true,
      result: null,
    };
  }

  let analysis: ProblemAnalysis;

  try {
    analysis = await analyzeProblem(trimmed);
  } catch {
    await recordAiRun(sessionId, "wrong", false);
    return errorState(GENERIC_ERROR);
  }

  await recordAiRun(sessionId, "wrong", true);

  let problemId: string;

  try {
    const [inserted] = await db
      .insert(problems)
      .values({
        sessionId,
        description: trimmed,
        aiCategory: analysis.category,
        aiCheck: storedCheckText(analysis),
        aiProperFix: analysis.properFix.join("\n"),
      })
      .returning({ id: problems.id });

    problemId = inserted.id;
  } catch {
    return errorState(GENERIC_ERROR);
  }

  return {
    status: "success",
    message: null,
    limitReached: false,
    result: toResult(analysis, problemId, trimmed),
  };
}

export type WrongReminderState = {
  status: "idle" | "done" | "error";
  error: string | null;
  saved: {
    suggestionId: string;
    category: string;
    dueLabel: string;
    startIso: string;
  } | null;
};

export async function saveWrongReminder(
  _previousState: WrongReminderState,
  formData: FormData,
): Promise<WrongReminderState> {
  void _previousState;

  const sessionId = await getSessionId();

  if (!sessionId) {
    return { status: "error", error: SAVE_ERROR, saved: null };
  }

  const problemId = formData.get("problemId");
  const choice = formData.get("choice");
  const whenIso = formData.get("whenIso");
  const offsetRaw = formData.get("offsetMinutes");

  if (
    typeof problemId !== "string" ||
    typeof choice !== "string" ||
    !isReminderChoice(choice) ||
    typeof whenIso !== "string" ||
    whenIso.length === 0
  ) {
    return { status: "error", error: SAVE_ERROR, saved: null };
  }

  const when = new Date(whenIso);

  if (Number.isNaN(when.getTime())) {
    return { status: "error", error: SAVE_ERROR, saved: null };
  }

  const offsetMinutes = Number(offsetRaw);
  const safeOffset = Number.isFinite(offsetMinutes)
    ? Math.max(-840, Math.min(840, offsetMinutes))
    : 0;

  const now = new Date();
  const dueInDays = dueInDaysFromNow(when, now);

  if (when.getTime() < now.getTime() - 60_000) {
    return {
      status: "error",
      error: "Please pick a time in the future.",
      saved: null,
    };
  }

  if (dueInDays > 90) {
    return {
      status: "error",
      error: "Please pick a time within the next 90 days.",
      saved: null,
    };
  }

  let problem:
    | {
        id: string;
        description: string;
        aiCategory: string;
        aiCheck: string;
      }
    | undefined;

  try {
    [problem] = await db
      .select({
        id: problems.id,
        description: problems.description,
        aiCategory: problems.aiCategory,
        aiCheck: problems.aiCheck,
      })
      .from(problems)
      .where(
        and(eq(problems.id, problemId), eq(problems.sessionId, sessionId)),
      )
      .limit(1);
  } catch {
    return { status: "error", error: SAVE_ERROR, saved: null };
  }

  if (!problem) {
    return {
      status: "error",
      error: "We couldn't find that problem. Please describe it again.",
      saved: null,
    };
  }

  // The page never shows the reminder section for an unsafe answer, and the
  // server refuses one too in case the form is posted directly.
  if (storedCheckIsUnsafe(problem.aiCheck)) {
    return {
      status: "error",
      error:
        "Stop and call a licensed professional or the emergency service now.",
      saved: null,
    };
  }

  let saved: NonNullable<WrongReminderState["saved"]> | null = null;

  try {
    const [used] = await db
      .select({ total: count() })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.sessionId, sessionId),
          ne(suggestions.source, "plan"),
          inArray(suggestions.status, ["saved", "snoozed"]),
        ),
      );

    if ((used?.total ?? 0) >= MAX_CUSTOM_REMINDERS) {
      return {
        status: "error",
        error: CUSTOM_REMINDER_LIMIT_MESSAGE,
        saved: null,
      };
    }

    const suggestionId = crypto.randomUUID();
    const dueLabel = formatDueLabel(when, safeOffset);

    await db.batch([
      db.insert(suggestions).values({
        id: suggestionId,
        sessionId,
        problemId: problem.id,
        source: "wrong",
        reminderChoice: choice,
        category: problem.aiCategory,
        title: problem.aiCategory,
        dueText: dueLabel,
        dueInDays: Math.max(0, dueInDays),
        dueAt: when,
        confidence: "High",
        reasonQuote: problem.description,
        readyBrief: problem.description,
        guidanceNote: GUIDANCE_NOTE,
        status: "saved",
      }),
      db.insert(feedback).values({
        sessionId,
        suggestionId,
        kind: "saved",
        value: "saved",
      }),
    ]);

    revalidatePath("/home");
    revalidatePath("/reminders");

    saved = {
      suggestionId,
      category: problem.aiCategory,
      dueLabel,
      startIso: when.toISOString(),
    };
  } catch {
    return { status: "error", error: SAVE_ERROR, saved: null };
  }

  if (saved) {
    const href = await firstPreviewHref(sessionId, saved.suggestionId, "/wrong");

    if (href) {
      redirect(href);
    }
  }

  return { status: "done", error: null, saved };
}
