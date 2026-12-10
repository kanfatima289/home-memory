import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const newId = () => crypto.randomUUID();

const createdAtColumn = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const confidenceEnum = pgEnum("confidence", ["High", "Medium", "Low"]);

export const suggestionStatusEnum = pgEnum("suggestion_status", [
  "shown",
  "saved",
  "snoozed",
  "not_needed",
  "done",
]);

export const feedbackKindEnum = pgEnum("feedback_kind", [
  "would_act",
  "saved",
  "snoozed",
  "not_needed",
  "ai_helpful",
]);

export const followupOutcomeEnum = pgEnum("followup_outcome", [
  "booked_urban_company",
  "went_local",
  "did_it_myself",
  "did_not_need_it",
]);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    createdAt: createdAtColumn(),
    lastJobWentWell: boolean("last_job_went_well").notNull().default(false),
    rebookedWithin90d: boolean("rebooked_within_90d").notNull().default(false),
    anythingElse: text("anything_else"),
    source: text("source").notNull().default("screener"),
  },
  (table) => [
    check(
      "sessions_source_check",
      sql`${table.source} in ('screener', 'rating', 'wrong')`,
    ),
  ],
);

export const visits = pgTable(
  "visits",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    page: text("page").notNull(),
    visitedOn: date("visited_on").notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [
    uniqueIndex("visits_session_page_day_idx").on(
      table.sessionId,
      table.page,
      table.visitedOn,
    ),
    index("visits_session_id_idx").on(table.sessionId),
  ],
);

export const debriefs = pgTable(
  "debriefs",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    doneMonth: text("done_month").notNull(),
    rating: integer("rating"),
    proPointedOut: text("pro_pointed_out"),
    leftUndone: text("left_undone"),
    noticed: text("noticed"),
    anythingElse: text("anything_else"),
    savedAt: timestamp("saved_at", { withTimezone: true }),
    createdAt: createdAtColumn(),
  },
  (table) => [
    check(
      "debriefs_rating_check",
      sql`${table.rating} is null or (${table.rating} >= 1 and ${table.rating} <= 5)`,
    ),
    index("debriefs_session_id_idx").on(table.sessionId),
  ],
);

export const problems = pgTable(
  "problems",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    aiCategory: text("ai_category").notNull(),
    aiCheck: text("ai_check").notNull(),
    aiProperFix: text("ai_proper_fix").notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [index("problems_session_id_idx").on(table.sessionId)],
);

export const suggestions = pgTable(
  "suggestions",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    debriefId: text("debrief_id").references(() => debriefs.id, {
      onDelete: "set null",
    }),
    problemId: text("problem_id").references(() => problems.id, {
      onDelete: "set null",
    }),
    source: text("source").notNull().default("plan"),
    todoKind: text("todo_kind"),
    reminderChoice: text("reminder_choice"),
    category: text("category").notNull(),
    title: text("title").notNull(),
    dueText: text("due_text").notNull(),
    dueInDays: integer("due_in_days").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    confidence: confidenceEnum("confidence").notNull(),
    reasonQuote: text("reason_quote").notNull(),
    // True when the reason quote was checked against the customer's own words.
    // A card with false is never shown.
    quoteMatch: boolean("quote_match").notNull().default(true),
    readyBrief: text("ready_brief").notNull(),
    guidanceNote: text("guidance_note").notNull(),
    status: suggestionStatusEnum("status").notNull().default("shown"),
    snoozedUntil: timestamp("snoozed_until", { withTimezone: true }),
    createdAt: createdAtColumn(),
  },
  (table) => [
    check(
      "suggestions_due_in_days_check",
      sql`${table.dueInDays} >= 0 and ${table.dueInDays} <= 90`,
    ),
    check(
      "suggestions_source_check",
      sql`${table.source} in ('plan', 'wrong', 'todo')`,
    ),
    check(
      "suggestions_todo_kind_check",
      sql`${table.todoKind} is null or ${table.todoKind} in ('service', 'unsupported', 'unsafe')`,
    ),
    check(
      "suggestions_reminder_choice_check",
      sql`${table.reminderChoice} is null or ${table.reminderChoice} in ('evening', 'tomorrow', 'weekend', 'date')`,
    ),
    index("suggestions_session_id_idx").on(table.sessionId),
    index("suggestions_debrief_id_idx").on(table.debriefId),
    index("suggestions_problem_id_idx").on(table.problemId),
  ],
);

export const feedback = pgTable(
  "feedback",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    suggestionId: text("suggestion_id").references(() => suggestions.id, {
      onDelete: "set null",
    }),
    problemId: text("problem_id").references(() => problems.id, {
      onDelete: "set null",
    }),
    kind: feedbackKindEnum("kind").notNull(),
    value: text("value").notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [
    index("feedback_session_id_idx").on(table.sessionId),
    index("feedback_suggestion_id_idx").on(table.suggestionId),
    index("feedback_problem_id_idx").on(table.problemId),
    // One "Was this helpful?" vote per card or answer. The action updates the
    // same row when the customer changes their mind.
    uniqueIndex("feedback_ai_helpful_suggestion_idx")
      .on(table.suggestionId)
      .where(sql`${table.kind} = 'ai_helpful' and ${table.suggestionId} is not null`),
    uniqueIndex("feedback_ai_helpful_problem_idx")
      .on(table.problemId)
      .where(sql`${table.kind} = 'ai_helpful' and ${table.problemId} is not null`),
  ],
);

export const followups = pgTable(
  "followups",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    suggestionId: text("suggestion_id").references(() => suggestions.id, {
      onDelete: "set null",
    }),
    outcome: followupOutcomeEnum("outcome").notNull(),
    checkpoint: integer("checkpoint").notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [
    check(
      "followups_checkpoint_check",
      sql`${table.checkpoint} in (30, 60, 90)`,
    ),
    index("followups_session_id_idx").on(table.sessionId),
    index("followups_suggestion_id_idx").on(table.suggestionId),
    uniqueIndex("followups_suggestion_checkpoint_idx").on(
      table.suggestionId,
      table.checkpoint,
    ),
  ],
);

export const calendarDownloads = pgTable(
  "calendar_downloads",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    suggestionId: text("suggestion_id").references(() => suggestions.id, {
      onDelete: "set null",
    }),
    withFollowups: boolean("with_followups").notNull().default(false),
    createdAt: createdAtColumn(),
  },
  (table) => [
    index("calendar_downloads_session_id_idx").on(table.sessionId),
    index("calendar_downloads_suggestion_id_idx").on(table.suggestionId),
  ],
);

export const aiFeatureEnum = pgEnum("ai_feature", ["plan", "todo", "wrong"]);

// One row per customer action that called the AI, including failures, so the
// admin dashboard can show how often a call ended without a usable result.
export const aiRuns = pgTable(
  "ai_runs",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    feature: aiFeatureEnum("feature").notNull(),
    ok: boolean("ok").notNull(),
    createdAt: createdAtColumn(),
  },
  (table) => [index("ai_runs_session_id_idx").on(table.sessionId)],
);

export const suggestionRuns = pgTable(
  "suggestion_runs",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    attempt: integer("attempt").notNull(),
    returned: integer("returned").notNull(),
    quotePassed: integer("quote_passed").notNull(),
    valid: integer("valid").notNull(),
    failureReason: text("failure_reason"),
    createdAt: createdAtColumn(),
  },
  (table) => [
    check(
      "suggestion_runs_counts_check",
      sql`${table.attempt} >= 1 and ${table.returned} >= 0 and ${table.quotePassed} >= 0 and ${table.quotePassed} <= ${table.returned} and ${table.valid} >= 0 and ${table.valid} <= ${table.returned}`,
    ),
    index("suggestion_runs_session_id_idx").on(table.sessionId),
  ],
);

// What a customer said could have been better after rating a job 1-3 stars.
// One row per rated job, so the reasons and note stay attached to that job.
export const lowRatingFeedback = pgTable(
  "low_rating_feedback",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    debriefId: text("debrief_id")
      .notNull()
      .references(() => debriefs.id, { onDelete: "cascade" }),
    reasons: text("reasons").array().notNull().default(sql`'{}'::text[]`),
    note: text("note"),
    createdAt: createdAtColumn(),
  },
  (table) => [
    check(
      "low_rating_feedback_reasons_check",
      sql`${table.reasons} <@ array['quality', 'timing', 'behaviour', 'price', 'other']::text[]`,
    ),
    uniqueIndex("low_rating_feedback_debrief_id_idx").on(table.debriefId),
    index("low_rating_feedback_session_id_idx").on(table.sessionId),
  ],
);

export const previewWouldWantEnum = pgEnum("preview_would_want", [
  "yes",
  "maybe",
  "no",
]);

export const previewChannelEnum = pgEnum("preview_channel", [
  "notification",
  "widget",
  "calendar",
  "none",
]);

export const previewReactionEnum = pgEnum("preview_reaction", [
  "tap",
  "ignore",
  "turn_off",
  "depends",
]);

// What the customer said after the mock-up reminder preview. One row per
// session and reminder; a row with no answers means they saw it and skipped.
export const previewResponses = pgTable(
  "preview_responses",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    suggestionId: text("suggestion_id").references(() => suggestions.id, {
      onDelete: "set null",
    }),
    wouldWant: previewWouldWantEnum("would_want"),
    channel: previewChannelEnum("channel"),
    reaction: previewReactionEnum("reaction"),
    note: text("note"),
    createdAt: createdAtColumn(),
  },
  (table) => [
    uniqueIndex("preview_responses_session_suggestion_idx").on(
      table.sessionId,
      table.suggestionId,
    ),
    index("preview_responses_session_id_idx").on(table.sessionId),
  ],
);
