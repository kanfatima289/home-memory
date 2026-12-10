"use server";

import { and, count, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { problems, sessions } from "@/db/schema";
import { ensureSessionId } from "@/lib/session";
import {
  DAILY_PROBLEM_LIMIT,
  MAX_DESCRIPTION_LENGTH,
  analyzeProblem,
  storedCheckText,
  type ProblemAnalysis,
} from "@/lib/problem-analysis";

const LIMIT_MESSAGE = `You've reached today's limit of ${DAILY_PROBLEM_LIMIT} checks. Please come back tomorrow. Your plan and reminders are still here.`;

const GENERIC_ERROR = "We couldn't look at that just now. Please try again.";

export type ProblemState = {
  status: "idle" | "error" | "success";
  message: string | null;
  limitReached: boolean;
  result: {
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

function toResult(analysis: ProblemAnalysis): ProblemState["result"] {
  return {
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
    return errorState(GENERIC_ERROR);
  }

  try {
    await db.insert(problems).values({
      sessionId,
      description: trimmed,
      aiCategory: analysis.category,
      aiCheck: storedCheckText(analysis),
      aiProperFix: analysis.properFix.join("\n"),
    });
  } catch {
    return errorState(GENERIC_ERROR);
  }

  return {
    status: "success",
    message: null,
    limitReached: false,
    result: toResult(analysis),
  };
}
