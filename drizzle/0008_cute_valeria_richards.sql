ALTER TABLE "debriefs" ADD COLUMN "saved_at" timestamp with time zone;--> statement-breakpoint
UPDATE "debriefs" SET "saved_at" = "created_at" WHERE "saved_at" IS NULL;