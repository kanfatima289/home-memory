// The reasons a customer can pick after rating a job 1-3 stars. Slugs are what
// the database stores; labels are what the customer sees.
export const LOW_RATING_REASONS = [
  { value: "quality", label: "Quality of the work" },
  { value: "timing", label: "Arriving on time" },
  { value: "behaviour", label: "Behaviour of the professional" },
  { value: "price", label: "Price" },
  { value: "other", label: "Something else" },
] as const;

export type LowRatingReason = (typeof LOW_RATING_REASONS)[number]["value"];

export const MAX_LOW_RATING_NOTE_LENGTH = 1000;

export function isLowRatingReason(value: string): value is LowRatingReason {
  return LOW_RATING_REASONS.some((reason) => reason.value === value);
}

export function lowRatingReasonLabel(value: string): string {
  return LOW_RATING_REASONS.find((reason) => reason.value === value)?.label ?? value;
}
