export function sourceLabel(source: string): string | null {
  if (source === "wrong") {
    return "From Something's wrong";
  }

  return null;
}

export function sourceSectionTitle(source: string): string {
  return source === "wrong" ? "From Something's wrong" : "From your plan";
}
