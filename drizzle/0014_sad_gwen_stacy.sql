CREATE TYPE "public"."ai_feature" AS ENUM('plan', 'todo', 'wrong');--> statement-breakpoint
CREATE TABLE "ai_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"feature" "ai_feature" NOT NULL,
	"ok" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "feedback" ADD COLUMN "problem_id" text;--> statement-breakpoint
ALTER TABLE "suggestions" ADD COLUMN "quote_match" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "ai_runs" ADD CONSTRAINT "ai_runs_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_runs_session_id_idx" ON "ai_runs" USING btree ("session_id");--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_problem_id_idx" ON "feedback" USING btree ("problem_id");--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_ai_helpful_suggestion_idx" ON "feedback" USING btree ("suggestion_id") WHERE "feedback"."kind" = 'ai_helpful' and "feedback"."suggestion_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_ai_helpful_problem_idx" ON "feedback" USING btree ("problem_id") WHERE "feedback"."kind" = 'ai_helpful' and "feedback"."problem_id" is not null;