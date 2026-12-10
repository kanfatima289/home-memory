export const FOLLOWUP_CHECKPOINTS = [30, 60, 90] as const;

export type FollowupCheckpoint = (typeof FOLLOWUP_CHECKPOINTS)[number];

export type FollowupOutcome =
  | "booked_urban_company"
  | "went_local"
  | "did_it_myself"
  | "did_not_need_it";

export const FOLLOWUP_OUTCOMES: {
  value: FollowupOutcome;
  label: string;
}[] = [
  { value: "booked_urban_company", label: "Booked through Urban Company" },
  { value: "went_local", label: "Went to a local provider" },
  { value: "did_it_myself", label: "Did it myself" },
  { value: "did_not_need_it", label: "Didn't need it" },
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isSuggestionId(
  value: string | null | undefined,
): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isFollowupOutcome(value: string): value is FollowupOutcome {
  return FOLLOWUP_OUTCOMES.some((option) => option.value === value);
}

export function parseCheckpoint(
  value: string | null | undefined,
): FollowupCheckpoint | null {
  if (typeof value !== "string") {
    return null;
  }

  const parsed = Number(value);

  return (FOLLOWUP_CHECKPOINTS as readonly number[]).includes(parsed)
    ? (parsed as FollowupCheckpoint)
    : null;
}
