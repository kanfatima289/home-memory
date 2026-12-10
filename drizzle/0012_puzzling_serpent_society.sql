ALTER TYPE "public"."suggestion_status" ADD VALUE 'done';--> statement-breakpoint
ALTER TABLE "suggestions" DROP CONSTRAINT "suggestions_source_check";--> statement-breakpoint
ALTER TABLE "suggestions" ADD COLUMN "todo_kind" text;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_todo_kind_check" CHECK ("suggestions"."todo_kind" is null or "suggestions"."todo_kind" in ('service', 'unsupported', 'unsafe'));--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_source_check" CHECK ("suggestions"."source" in ('plan', 'wrong', 'todo'));