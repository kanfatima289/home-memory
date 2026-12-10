CREATE TYPE "public"."preview_channel" AS ENUM('notification', 'widget', 'calendar', 'none');--> statement-breakpoint
CREATE TYPE "public"."preview_reaction" AS ENUM('tap', 'ignore', 'turn_off', 'depends');--> statement-breakpoint
CREATE TYPE "public"."preview_would_want" AS ENUM('yes', 'maybe', 'no');--> statement-breakpoint
CREATE TABLE "preview_responses" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"suggestion_id" text,
	"would_want" "preview_would_want",
	"channel" "preview_channel",
	"reaction" "preview_reaction",
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "preview_responses" ADD CONSTRAINT "preview_responses_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preview_responses" ADD CONSTRAINT "preview_responses_suggestion_id_suggestions_id_fk" FOREIGN KEY ("suggestion_id") REFERENCES "public"."suggestions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "preview_responses_session_suggestion_idx" ON "preview_responses" USING btree ("session_id","suggestion_id");--> statement-breakpoint
CREATE INDEX "preview_responses_session_id_idx" ON "preview_responses" USING btree ("session_id");