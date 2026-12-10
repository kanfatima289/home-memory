// Where a reminder came from. These are labels, not questions, so none of them
// ends with a question mark even though the problem page is called
// "Something went wrong?".
const SOURCE_LABELS: Record<string, string> = {
  plan: "From your plan",
  wrong: "From a problem you described",
  todo: "From your to-do list",
};

export function sourceLabel(source: string): string | null {
  return SOURCE_LABELS[source] ?? null;
}

export function sourceSectionTitle(source: string): string {
  return SOURCE_LABELS[source] ?? "From your plan";
}
