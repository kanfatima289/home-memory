CREATE TYPE "public"."confidence" AS ENUM('High', 'Medium', 'Low');--> statement-breakpoint
CREATE TYPE "public"."feedback_kind" AS ENUM('would_act', 'saved', 'not_needed');--> statement-breakpoint
CREATE TYPE "public"."followup_outcome" AS ENUM('booked_urban_company', 'went_local', 'did_it_myself', 'did_not_need_it');--> statement-breakpoint
CREATE TYPE "public"."suggestion_status" AS ENUM('shown', 'saved', 'snoozed', 'not_needed');--> statement-breakpoint
CREATE TABLE "debriefs" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"category" text NOT NULL,
	"done_month" text NOT NULL,
	"pro_pointed_out" text,
	"left_undone" text,
	"noticed" text,
	"anything_else" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"suggestion_id" text,
	"kind" "feedback_kind" NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "followups" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"suggestion_id" text,
	"outcome" "followup_outcome" NOT NULL,
	"checkpoint" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "followups_checkpoint_check" CHECK ("followups"."checkpoint" in (30, 60, 90))
);
--> statement-breakpoint
CREATE TABLE "problems" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"description" text NOT NULL,
	"ai_category" text NOT NULL,
	"ai_check" text NOT NULL,
	"ai_proper_fix" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_job_went_well" boolean DEFAULT false NOT NULL,
	"rebooked_within_90d" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suggestions" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"debrief_id" text,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"due_text" text NOT NULL,
	"due_in_days" integer NOT NULL,
	"confidence" "confidence" NOT NULL,
	"reason_quote" text NOT NULL,
	"ready_brief" text NOT NULL,
	"guidance_note" text NOT NULL,
	"status" "suggestion_status" DEFAULT 'shown' NOT NULL,
	"snoozed_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "debriefs" ADD CONSTRAINT "debriefs_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_suggestion_id_suggestions_id_fk" FOREIGN KEY ("suggestion_id") REFERENCES "public"."suggestions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followups" ADD CONSTRAINT "followups_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followups" ADD CONSTRAINT "followups_suggestion_id_suggestions_id_fk" FOREIGN KEY ("suggestion_id") REFERENCES "public"."suggestions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problems" ADD CONSTRAINT "problems_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_debrief_id_debriefs_id_fk" FOREIGN KEY ("debrief_id") REFERENCES "public"."debriefs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "debriefs_session_id_idx" ON "debriefs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "feedback_session_id_idx" ON "feedback" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "feedback_suggestion_id_idx" ON "feedback" USING btree ("suggestion_id");--> statement-breakpoint
CREATE INDEX "followups_session_id_idx" ON "followups" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "followups_suggestion_id_idx" ON "followups" USING btree ("suggestion_id");--> statement-breakpoint
CREATE INDEX "problems_session_id_idx" ON "problems" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "suggestions_session_id_idx" ON "suggestions" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "suggestions_debrief_id_idx" ON "suggestions" USING btree ("debrief_id");