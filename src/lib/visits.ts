import { sql } from "drizzle-orm";
import { db } from "@/db";
import { visits } from "@/db/schema";

// Records one visit per session, page and UTC calendar day. Does nothing on a
// repeat open the same day, and never lets a logging failure break the page.
export async function recordHomeVisit(sessionId: string): Promise<void> {
  try {
    await db
      .insert(visits)
      .values({
        sessionId,
        page: "home",
        visitedOn: sql`(now() at time zone 'UTC')::date`,
      })
      .onConflictDoNothing();
  } catch {
    // Visit tracking is best effort.
  }
}
