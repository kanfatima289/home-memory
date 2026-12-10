import { asc } from "drizzle-orm";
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
import { toCsv } from "./csv";
import type { ExportTable } from "./export-tables";
import { getSessionLabels } from "./session-labels";

export async function buildExport(
  table: ExportTable,
): Promise<{ fileName: string; csv: string }> {
  const labels = await getSessionLabels();
  const label = (sessionId: string) => labels.get(sessionId) ?? "unknown";
  const fileName = `home-memory-${table}-${new Date().toISOString().slice(0, 10)}.csv`;

  switch (table) {
    case "sessions": {
      const rows = await db
        .select({
          id: sessions.id,
          createdAt: sessions.createdAt,
          lastJobWentWell: sessions.lastJobWentWell,
          source: sessions.source,
          anythingElse: sessions.anythingElse,
        })
        .from(sessions)
        .orderBy(asc(sessions.createdAt), asc(sessions.id));

      return {
        fileName,
        csv: toCsv(
          [
            "session_label",
            "created_at",
            "last_job_went_well",
            "source",
            "anything_else",
          ],
          rows.map((row) => [
            label(row.id),
            row.createdAt,
            row.lastJobWentWell,
            row.source,
            row.anythingElse,
          ]),
        ),
      };
    }

    case "debriefs": {
      const rows = await db
        .select({
          id: debriefs.id,
          sessionId: debriefs.sessionId,
          createdAt: debriefs.createdAt,
          category: debriefs.category,
          doneMonth: debriefs.doneMonth,
          rating: debriefs.rating,
          proPointedOut: debriefs.proPointedOut,
          leftUndone: debriefs.leftUndone,
          noticed: debriefs.noticed,
          anythingElse: debriefs.anythingElse,
          savedAt: debriefs.savedAt,
        })
        .from(debriefs)
        .orderBy(asc(debriefs.createdAt), asc(debriefs.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "created_at",
            "category",
            "done_month",
            "rating",
            "pro_pointed_out",
            "left_undone",
            "noticed",
            "anything_else",
            "saved_at",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.createdAt,
            row.category,
            row.doneMonth,
            row.rating,
            row.proPointedOut,
            row.leftUndone,
            row.noticed,
            row.anythingElse,
            row.savedAt,
          ]),
        ),
      };
    }

    case "low-rating-feedback": {
      const rows = await db
        .select({
          id: lowRatingFeedback.id,
          sessionId: lowRatingFeedback.sessionId,
          debriefId: lowRatingFeedback.debriefId,
          createdAt: lowRatingFeedback.createdAt,
          reasons: lowRatingFeedback.reasons,
          note: lowRatingFeedback.note,
        })
        .from(lowRatingFeedback)
        .orderBy(asc(lowRatingFeedback.createdAt), asc(lowRatingFeedback.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "debrief_id",
            "created_at",
            "reasons",
            "note",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.debriefId,
            row.createdAt,
            row.reasons.join("; "),
            row.note,
          ]),
        ),
      };
    }

    case "preview-responses": {
      const rows = await db
        .select({
          sessionId: previewResponses.sessionId,
          wouldWant: previewResponses.wouldWant,
          channel: previewResponses.channel,
          reaction: previewResponses.reaction,
          note: previewResponses.note,
          createdAt: previewResponses.createdAt,
        })
        .from(previewResponses)
        .orderBy(asc(previewResponses.createdAt), asc(previewResponses.id));

      return {
        fileName,
        csv: toCsv(
          [
            "session_label",
            "would_want",
            "channel",
            "reaction",
            "note",
            "created_at",
          ],
          rows.map((row) => [
            label(row.sessionId),
            row.wouldWant,
            row.channel,
            row.reaction,
            row.note,
            row.createdAt,
          ]),
        ),
      };
    }

    case "suggestions": {
      const rows = await db
        .select({
          id: suggestions.id,
          sessionId: suggestions.sessionId,
          debriefId: suggestions.debriefId,
          problemId: suggestions.problemId,
          source: suggestions.source,
          todoKind: suggestions.todoKind,
          reminderChoice: suggestions.reminderChoice,
          createdAt: suggestions.createdAt,
          category: suggestions.category,
          title: suggestions.title,
          dueText: suggestions.dueText,
          dueInDays: suggestions.dueInDays,
          dueAt: suggestions.dueAt,
          confidence: suggestions.confidence,
          reasonQuote: suggestions.reasonQuote,
          readyBrief: suggestions.readyBrief,
          guidanceNote: suggestions.guidanceNote,
          status: suggestions.status,
          snoozedUntil: suggestions.snoozedUntil,
        })
        .from(suggestions)
        .orderBy(asc(suggestions.createdAt), asc(suggestions.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "debrief_id",
            "problem_id",
            "source",
            "todo_kind",
            "reminder_choice",
            "created_at",
            "category",
            "title",
            "due_text",
            "due_in_days",
            "due_at",
            "confidence",
            "reason_quote",
            "ready_brief",
            "guidance_note",
            "status",
            "snoozed_until",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.debriefId,
            row.problemId,
            row.source,
            row.todoKind,
            row.reminderChoice,
            row.createdAt,
            row.category,
            row.title,
            row.dueText,
            row.dueInDays,
            row.dueAt,
            row.confidence,
            row.reasonQuote,
            row.readyBrief,
            row.guidanceNote,
            row.status,
            row.snoozedUntil,
          ]),
        ),
      };
    }

    case "problems": {
      const rows = await db
        .select({
          id: problems.id,
          sessionId: problems.sessionId,
          createdAt: problems.createdAt,
          description: problems.description,
          aiCategory: problems.aiCategory,
          aiCheck: problems.aiCheck,
          aiProperFix: problems.aiProperFix,
        })
        .from(problems)
        .orderBy(asc(problems.createdAt), asc(problems.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "created_at",
            "description",
            "ai_category",
            "ai_check",
            "ai_proper_fix",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.createdAt,
            row.description,
            row.aiCategory,
            row.aiCheck,
            row.aiProperFix,
          ]),
        ),
      };
    }

    case "feedback": {
      const rows = await db
        .select({
          id: feedback.id,
          sessionId: feedback.sessionId,
          suggestionId: feedback.suggestionId,
          problemId: feedback.problemId,
          createdAt: feedback.createdAt,
          kind: feedback.kind,
          value: feedback.value,
        })
        .from(feedback)
        .orderBy(asc(feedback.createdAt), asc(feedback.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "suggestion_id",
            "problem_id",
            "created_at",
            "kind",
            "value",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.suggestionId,
            row.problemId,
            row.createdAt,
            row.kind,
            row.value,
          ]),
        ),
      };
    }

    case "followups": {
      const rows = await db
        .select({
          id: followups.id,
          sessionId: followups.sessionId,
          suggestionId: followups.suggestionId,
          createdAt: followups.createdAt,
          outcome: followups.outcome,
          checkpoint: followups.checkpoint,
        })
        .from(followups)
        .orderBy(asc(followups.createdAt), asc(followups.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "suggestion_id",
            "created_at",
            "outcome",
            "checkpoint",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.suggestionId,
            row.createdAt,
            row.outcome,
            row.checkpoint,
          ]),
        ),
      };
    }

    case "calendar-downloads": {
      const rows = await db
        .select({
          id: calendarDownloads.id,
          sessionId: calendarDownloads.sessionId,
          suggestionId: calendarDownloads.suggestionId,
          createdAt: calendarDownloads.createdAt,
          withFollowups: calendarDownloads.withFollowups,
        })
        .from(calendarDownloads)
        .orderBy(asc(calendarDownloads.createdAt), asc(calendarDownloads.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "suggestion_id",
            "created_at",
            "with_followups",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.suggestionId,
            row.createdAt,
            row.withFollowups,
          ]),
        ),
      };
    }

    case "visits": {
      const rows = await db
        .select({
          id: visits.id,
          sessionId: visits.sessionId,
          page: visits.page,
          visitedOn: visits.visitedOn,
          createdAt: visits.createdAt,
        })
        .from(visits)
        .orderBy(asc(visits.createdAt), asc(visits.id));

      return {
        fileName,
        csv: toCsv(
          ["id", "session_label", "page", "visited_on", "created_at"],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.page,
            row.visitedOn,
            row.createdAt,
          ]),
        ),
      };
    }

    case "suggestion-runs": {
      const rows = await db
        .select({
          id: suggestionRuns.id,
          sessionId: suggestionRuns.sessionId,
          createdAt: suggestionRuns.createdAt,
          attempt: suggestionRuns.attempt,
          returned: suggestionRuns.returned,
          quotePassed: suggestionRuns.quotePassed,
          valid: suggestionRuns.valid,
          failureReason: suggestionRuns.failureReason,
        })
        .from(suggestionRuns)
        .orderBy(asc(suggestionRuns.createdAt), asc(suggestionRuns.id));

      return {
        fileName,
        csv: toCsv(
          [
            "id",
            "session_label",
            "created_at",
            "attempt",
            "returned",
            "quote_passed",
            "valid",
            "failure_reason",
          ],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.createdAt,
            row.attempt,
            row.returned,
            row.quotePassed,
            row.valid,
            row.failureReason,
          ]),
        ),
      };
    }

    case "ai-runs": {
      const rows = await db
        .select({
          id: aiRuns.id,
          sessionId: aiRuns.sessionId,
          createdAt: aiRuns.createdAt,
          feature: aiRuns.feature,
          ok: aiRuns.ok,
        })
        .from(aiRuns)
        .orderBy(asc(aiRuns.createdAt), asc(aiRuns.id));

      return {
        fileName,
        csv: toCsv(
          ["id", "session_label", "created_at", "feature", "ok"],
          rows.map((row) => [
            row.id,
            label(row.sessionId),
            row.createdAt,
            row.feature,
            row.ok,
          ]),
        ),
      };
    }
  }
}
