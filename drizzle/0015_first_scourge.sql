CREATE TABLE "low_rating_feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"debrief_id" text NOT NULL,
	"reasons" text[] DEFAULT '{}'::text[] NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "low_rating_feedback_reasons_check" CHECK ("low_rating_feedback"."reasons" <@ array['quality', 'timing', 'behaviour', 'price', 'other']::text[])
);
--> statement-breakpoint
ALTER TABLE "low_rating_feedback" ADD CONSTRAINT "low_rating_feedback_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "low_rating_feedback" ADD CONSTRAINT "low_rating_feedback_debrief_id_debriefs_id_fk" FOREIGN KEY ("debrief_id") REFERENCES "public"."debriefs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "low_rating_feedback_debrief_id_idx" ON "low_rating_feedback" USING btree ("debrief_id");--> statement-breakpoint
CREATE INDEX "low_rating_feedback_session_id_idx" ON "low_rating_feedback" USING btree ("session_id");