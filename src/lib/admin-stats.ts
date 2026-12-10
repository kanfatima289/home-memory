import { and, count, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  aiRuns,
  calendarDownloads,
  debriefs,
  feedback,
  followups,
  lowRatingFeedback,
  problems,
  previewResponses,
  sessions,
  suggestions,
  suggestionRuns,
  visits,
} from "@/db/schema";
import type { FollowupOutcome } from "@/lib/followup";
import { hasPersonalData } from "@/lib/personal-data";
import { getSessionLabels } from "@/lib/session-labels";

export type AdminStats = {
  totalSessions: number;
  ratingSubmissions: number;
  ratingStars: { stars: number; total: number }[];
  ratedSessions: number;
  goodRatingSessions: number;
  lowRatingSessions: number;
  lowRatingFeedbackRows: number;
  lowRatingReasons: { reason: string; total: number }[];
  previewSessions: number;
  previewAnswered: number;
  previewWouldWant: { value: string; total: number }[];
  previewChannel: { value: string; total: number }[];
  previewReaction: { value: string; total: number }[];
  previewNotes: { note: string; sessionLabel: string; createdAt: Date }[];
  returnedLaterSessions: number;
  homeVisitDays: { label: string; days: number }[];
  debriefSessions: number;
  remindersShown: number;
  remindersSaved: number;
  remindersNotNeeded: number;
  downloads: number;
  downloadedReminders: number;
  wouldAct: { value: string; total: number }[];
  aiHelpful: { value: string; total: number }[];
  aiCalls: { total: number; failed: number };
  quoteFirstTry: { returned: number; passed: number };
  wrongSessions: number;
  wrongReminderChoices: { choice: string; total: number }[];
  wrongRemindersTotal: number;
  wrongRemindersWithFollowup: number;
  todoItemsAdded: number;
  todoItemsWithReminder: number;
  todoItemsDone: number;
  todoItemsUnsupported: number;
  followups: { checkpoint: number; outcome: FollowupOutcome; total: number }[];
  latestReminders: {
    category: string;
    title: string;
    confidence: string;
    status: string;
    reasonQuote: string;
    createdAt: Date;
  }[];
  latestProblems: {
    description: string;
    aiCategory: string;
    createdAt: Date;
  }[];
};

export async function getAdminStats(): Promise<AdminStats> {
  const labels = await getSessionLabels();

  const ratedBySession = db
    .select({
      sessionId: debriefs.sessionId,
      topRating: sql<number>`max(${debriefs.rating})::int`.as("top_rating"),
    })
    .from(debriefs)
    .where(isNotNull(debriefs.rating))
    .groupBy(debriefs.sessionId)
    .as("rated_sessions");

  const [
    totalSessionsRows,
    ratingSubmissionsRows,
    ratingStarsRows,
    ratedSessionRows,
    returnedLaterRows,
    visitDayRows,
    debriefSessionsRows,
    remindersShownRows,
    remindersSavedRows,
    remindersNotNeededRows,
    downloadsRows,
    downloadedRemindersRows,
    wouldActRows,
    quoteRows,
    wrongSessionsRows,
    wrongReminderChoiceRows,
    wrongReminderTotalRows,
    wrongReminderFollowupRows,
    todoItemsAddedRows,
    todoItemsWithReminderRows,
    todoItemsDoneRows,
    todoItemsUnsupportedRows,
    followupRows,
    latestReminderRows,
    latestProblemRows,
    aiHelpfulRows,
    aiCallRows,
    lowRatingFeedbackRows,
    lowRatingReasonRows,
    previewSessionRows,
    previewAnsweredRows,
    previewWouldWantRows,
    previewChannelRows,
    previewReactionRows,
    previewNoteRows,
  ] = await Promise.all([
    db.select({ total: count() }).from(sessions),
    db
      .select({ total: count() })
      .from(debriefs)
      .where(isNotNull(debriefs.rating)),
    db
      .select({ stars: debriefs.rating, total: count() })
      .from(debriefs)
      .where(isNotNull(debriefs.rating))
      .groupBy(debriefs.rating),
    db
      .select({
        rated: count(),
        good: sql<number>`count(*) filter (where ${ratedBySession.topRating} >= 4)::int`,
        low: sql<number>`count(*) filter (where ${ratedBySession.topRating} <= 3)::int`,
      })
      .from(ratedBySession),
    db.execute(sql`
      select count(*)::int as total
      from (
        select session_id
        from visits
        where page = 'home'
        group by session_id
        having count(distinct visited_on) >= 2
      ) returning_sessions
    `),
    db
      .select({
        sessionId: visits.sessionId,
        days: sql<number>`count(distinct ${visits.visitedOn})::int`,
      })
      .from(visits)
      .where(eq(visits.page, "home"))
      .groupBy(visits.sessionId),
    db
      .select({ total: count() })
      .from(debriefs)
      .where(isNotNull(debriefs.savedAt)),
    db
      .select({ total: count() })
      .from(suggestions)
      .where(eq(suggestions.source, "plan")),
    db
      .select({ total: sql<number>`count(distinct ${feedback.suggestionId})::int` })
      .from(feedback)
      .innerJoin(suggestions, eq(feedback.suggestionId, suggestions.id))
      .where(and(eq(feedback.kind, "saved"), eq(suggestions.source, "plan"))),
    db
      .select({ total: sql<number>`count(distinct ${feedback.suggestionId})::int` })
      .from(feedback)
      .innerJoin(suggestions, eq(feedback.suggestionId, suggestions.id))
      .where(
        and(eq(feedback.kind, "not_needed"), eq(suggestions.source, "plan")),
      ),
    db.select({ total: count() }).from(calendarDownloads),
    db
      .select({
        total: sql<number>`count(distinct ${calendarDownloads.suggestionId})::int`,
      })
      .from(calendarDownloads),
    db
      .select({ value: feedback.value, total: count() })
      .from(feedback)
      .where(eq(feedback.kind, "would_act"))
      .groupBy(feedback.value),
    db
      .select({
        returned: sql<number>`coalesce(sum(${suggestionRuns.returned}), 0)::int`,
        passed: sql<number>`coalesce(sum(${suggestionRuns.quotePassed}), 0)::int`,
      })
      .from(suggestionRuns)
      .where(eq(suggestionRuns.attempt, 1)),
    db
      .select({ total: sql<number>`count(distinct ${problems.sessionId})::int` })
      .from(problems),
    db
      .select({ choice: suggestions.reminderChoice, total: count() })
      .from(suggestions)
      .where(eq(suggestions.source, "wrong"))
      .groupBy(suggestions.reminderChoice),
    db
      .select({ total: count() })
      .from(suggestions)
      .where(eq(suggestions.source, "wrong")),
    db
      .select({
        total: sql<number>`count(distinct ${followups.suggestionId})::int`,
      })
      .from(followups)
      .innerJoin(suggestions, eq(followups.suggestionId, suggestions.id))
      .where(eq(suggestions.source, "wrong")),
    db
      .select({ total: count() })
      .from(suggestions)
      .where(eq(suggestions.source, "todo")),
    db
      .select({
        total: sql<number>`count(distinct ${feedback.suggestionId})::int`,
      })
      .from(feedback)
      .innerJoin(suggestions, eq(feedback.suggestionId, suggestions.id))
      .where(and(eq(feedback.kind, "saved"), eq(suggestions.source, "todo"))),
    db
      .select({ total: count() })
      .from(suggestions)
      .where(
        and(eq(suggestions.source, "todo"), eq(suggestions.status, "done")),
      ),
    db
      .select({ total: count() })
      .from(suggestions)
      .where(
        and(
          eq(suggestions.source, "todo"),
          eq(suggestions.todoKind, "unsupported"),
        ),
      ),
    db
      .select({
        checkpoint: followups.checkpoint,
        outcome: followups.outcome,
        total: count(),
      })
      .from(followups)
      .groupBy(followups.checkpoint, followups.outcome),
    db
      .select({
        category: suggestions.category,
        title: suggestions.title,
        confidence: suggestions.confidence,
        status: suggestions.status,
        reasonQuote: suggestions.reasonQuote,
        createdAt: suggestions.createdAt,
      })
      .from(suggestions)
      .orderBy(desc(suggestions.createdAt))
      .limit(20),
    db
      .select({
        description: problems.description,
        aiCategory: problems.aiCategory,
        createdAt: problems.createdAt,
      })
      .from(problems)
      .orderBy(desc(problems.createdAt))
      .limit(20),
    db
      .select({ value: feedback.value, total: count() })
      .from(feedback)
      .where(eq(feedback.kind, "ai_helpful"))
      .groupBy(feedback.value),
    db
      .select({
        total: count(),
        failed: sql<number>`count(*) filter (where not ${aiRuns.ok})::int`,
      })
      .from(aiRuns),
    db.select({ total: count() }).from(lowRatingFeedback),
    db.execute(sql`
      select reason, count(*)::int as total
      from low_rating_feedback, unnest(reasons) as reason
      group by reason
    `),
    db
      .select({
        total: sql<number>`count(distinct ${previewResponses.sessionId})::int`,
      })
      .from(previewResponses),
    db
      .select({ total: count() })
      .from(previewResponses)
      .where(
        or(
          isNotNull(previewResponses.wouldWant),
          isNotNull(previewResponses.channel),
          isNotNull(previewResponses.reaction),
          isNotNull(previewResponses.note),
        ),
      ),
    db
      .select({ value: previewResponses.wouldWant, total: count() })
      .from(previewResponses)
      .where(isNotNull(previewResponses.wouldWant))
      .groupBy(previewResponses.wouldWant),
    db
      .select({ value: previewResponses.channel, total: count() })
      .from(previewResponses)
      .where(isNotNull(previewResponses.channel))
      .groupBy(previewResponses.channel),
    db
      .select({ value: previewResponses.reaction, total: count() })
      .from(previewResponses)
      .where(isNotNull(previewResponses.reaction))
      .groupBy(previewResponses.reaction),
    db
      .select({
        note: previewResponses.note,
        sessionId: previewResponses.sessionId,
        createdAt: previewResponses.createdAt,
      })
      .from(previewResponses)
      .where(isNotNull(previewResponses.note))
      .orderBy(desc(previewResponses.createdAt))
      .limit(100),
  ]);

  return {
    totalSessions: totalSessionsRows[0]?.total ?? 0,
    ratingSubmissions: ratingSubmissionsRows[0]?.total ?? 0,
    ratingStars: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      total: ratingStarsRows.find((row) => row.stars === stars)?.total ?? 0,
    })),
    ratedSessions: ratedSessionRows[0]?.rated ?? 0,
    goodRatingSessions: ratedSessionRows[0]?.good ?? 0,
    lowRatingSessions: ratedSessionRows[0]?.low ?? 0,
    lowRatingFeedbackRows: lowRatingFeedbackRows[0]?.total ?? 0,
    lowRatingReasons: lowRatingReasonRows.rows.map((row) => ({
      reason: String(row.reason),
      total: Number(row.total),
    })),
    previewSessions: previewSessionRows[0]?.total ?? 0,
    previewAnswered: previewAnsweredRows[0]?.total ?? 0,
    previewWouldWant: previewWouldWantRows.map((row) => ({
      value: row.value ?? "unknown",
      total: row.total,
    })),
    previewChannel: previewChannelRows.map((row) => ({
      value: row.value ?? "unknown",
      total: row.total,
    })),
    previewReaction: previewReactionRows.map((row) => ({
      value: row.value ?? "unknown",
      total: row.total,
    })),
    previewNotes: previewNoteRows
      .filter((row) => row.note !== null && !hasPersonalData(row.note))
      .slice(0, 20)
      .map((row) => ({
        note: row.note ?? "",
        sessionLabel: labels.get(row.sessionId) ?? "unknown",
        createdAt: row.createdAt,
      })),
    returnedLaterSessions: Number(returnedLaterRows.rows[0]?.total ?? 0),
    homeVisitDays: visitDayRows
      .map((row) => ({
        label: labels.get(row.sessionId) ?? "unknown",
        days: row.days,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    debriefSessions: debriefSessionsRows[0]?.total ?? 0,
    remindersShown: remindersShownRows[0]?.total ?? 0,
    remindersSaved: remindersSavedRows[0]?.total ?? 0,
    remindersNotNeeded: remindersNotNeededRows[0]?.total ?? 0,
    downloads: downloadsRows[0]?.total ?? 0,
    downloadedReminders: downloadedRemindersRows[0]?.total ?? 0,
    wouldAct: wouldActRows,
    aiHelpful: aiHelpfulRows,
    aiCalls: {
      total: aiCallRows[0]?.total ?? 0,
      failed: aiCallRows[0]?.failed ?? 0,
    },
    quoteFirstTry: {
      returned: quoteRows[0]?.returned ?? 0,
      passed: quoteRows[0]?.passed ?? 0,
    },
    wrongSessions: wrongSessionsRows[0]?.total ?? 0,
    wrongReminderChoices: wrongReminderChoiceRows.map((row) => ({
      choice: row.choice ?? "unknown",
      total: row.total,
    })),
    wrongRemindersTotal: wrongReminderTotalRows[0]?.total ?? 0,
    wrongRemindersWithFollowup: wrongReminderFollowupRows[0]?.total ?? 0,
    todoItemsAdded: todoItemsAddedRows[0]?.total ?? 0,
    todoItemsWithReminder: todoItemsWithReminderRows[0]?.total ?? 0,
    todoItemsDone: todoItemsDoneRows[0]?.total ?? 0,
    todoItemsUnsupported: todoItemsUnsupportedRows[0]?.total ?? 0,
    followups: followupRows,
    latestReminders: latestReminderRows.filter(
      (row) =>
        !hasPersonalData(row.title) && !hasPersonalData(row.reasonQuote),
    ),
    latestProblems: latestProblemRows.filter(
      (row) => !hasPersonalData(row.description),
    ),
  };
}
