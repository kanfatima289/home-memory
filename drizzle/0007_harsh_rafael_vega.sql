ALTER TABLE "sessions" DROP CONSTRAINT "sessions_source_check";--> statement-breakpoint
ALTER TABLE "debriefs" ADD COLUMN "rating" integer;--> statement-breakpoint
ALTER TABLE "debriefs" ADD CONSTRAINT "debriefs_rating_check" CHECK ("debriefs"."rating" is null or ("debriefs"."rating" >= 1 and "debriefs"."rating" <= 5));--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_source_check" CHECK ("sessions"."source" in ('screener', 'rating', 'wrong'));