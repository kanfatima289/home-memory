CREATE TABLE "calendar_downloads" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"suggestion_id" text,
	"with_followups" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suggestion_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"attempt" integer NOT NULL,
	"returned" integer NOT NULL,
	"quote_passed" integer NOT NULL,
	"valid" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "suggestion_runs_counts_check" CHECK ("suggestion_runs"."attempt" >= 1 and "suggestion_runs"."returned" >= 0 and "suggestion_runs"."quote_passed" >= 0 and "suggestion_runs"."quote_passed" <= "suggestion_runs"."returned" and "suggestion_runs"."valid" >= 0 and "suggestion_runs"."valid" <= "suggestion_runs"."returned")
);
--> statement-breakpoint
ALTER TABLE "calendar_downloads" ADD CONSTRAINT "calendar_downloads_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_downloads" ADD CONSTRAINT "calendar_downloads_suggestion_id_suggestions_id_fk" FOREIGN KEY ("suggestion_id") REFERENCES "public"."suggestions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestion_runs" ADD CONSTRAINT "suggestion_runs_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "calendar_downloads_session_id_idx" ON "calendar_downloads" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "calendar_downloads_suggestion_id_idx" ON "calendar_downloads" USING btree ("suggestion_id");--> statement-breakpoint
CREATE INDEX "suggestion_runs_session_id_idx" ON "suggestion_runs" USING btree ("session_id");