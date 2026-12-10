// Short non-answers customers type when they have nothing to add. They must
// never be treated as a real note or quoted back to them.
const NON_ANSWERS = new Set([
  "no",
  "nope",
  "nothing",
  "none",
  "nil",
  "na",
  "n a",
  "n/a",
  "nothing much",
  "nothing special",
  "not really",
  "no notes",
  "no comments",
  "nothing to add",
  "all good",
  "ok",
  "fine",
]);

function clean(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isMeaningfulNote(
  value: string | null | undefined,
): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const cleaned = clean(value);

  if (cleaned.length === 0 || NON_ANSWERS.has(cleaned)) {
    return false;
  }

  const words = cleaned.split(" ").filter(Boolean).length;

  return !(cleaned.length < 12 && words < 2);
}

export function meaningfulNote(value: string | null | undefined): string {
  return isMeaningfulNote(value) ? value.trim() : "";
}
