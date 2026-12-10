import { db } from "@/db";
import { aiRuns } from "@/db/schema";

export type AiFeature = "plan" | "todo" | "wrong";

// One row per customer action that called the AI. A call is only failed when
// the final result was unusable after any retries, never for a single bad try.
// Counting must never break the customer's action, so errors are ignored.
export async function recordAiRun(
  sessionId: string,
  feature: AiFeature,
  ok: boolean,
): Promise<void> {
  try {
    await db.insert(aiRuns).values({ sessionId, feature, ok });
  } catch {
    // The result the customer got is still correct without this row.
  }
}
