import { asc } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";

// Stable anonymous labels, S01, S02..., by session creation order. Used by both
// the admin dashboard and every CSV so real session ids never leave the server.
export async function getSessionLabels(): Promise<Map<string, string>> {
  const rows = await db
    .select({ id: sessions.id })
    .from(sessions)
    .orderBy(asc(sessions.createdAt), asc(sessions.id));

  return new Map(
    rows.map((row, index) => [row.id, `S${String(index + 1).padStart(2, "0")}`]),
  );
}
