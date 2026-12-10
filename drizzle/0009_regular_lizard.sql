CREATE TABLE "visits" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"page" text NOT NULL,
	"visited_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "visits_session_page_day_idx" ON "visits" USING btree ("session_id","page","visited_on");--> statement-breakpoint
CREATE INDEX "visits_session_id_idx" ON "visits" USING btree ("session_id");