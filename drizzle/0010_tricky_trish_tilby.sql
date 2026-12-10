ALTER TABLE "suggestions" ADD COLUMN "problem_id" text;--> statement-breakpoint
ALTER TABLE "suggestions" ADD COLUMN "source" text DEFAULT 'plan' NOT NULL;--> statement-breakpoint
ALTER TABLE "suggestions" ADD COLUMN "reminder_choice" text;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "suggestions_problem_id_idx" ON "suggestions" USING btree ("problem_id");--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_source_check" CHECK ("suggestions"."source" in ('plan', 'wrong'));--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_reminder_choice_check" CHECK ("suggestions"."reminder_choice" is null or "suggestions"."reminder_choice" in ('evening', 'tomorrow', 'weekend', 'date'));