export const EXPORT_TABLES = [
  { value: "sessions", label: "Sessions" },
  { value: "debriefs", label: "Debriefs" },
  { value: "low-rating-feedback", label: "Low rating feedback" },
  { value: "preview-responses", label: "Reminder preview" },
  { value: "suggestions", label: "Reminders" },
  { value: "problems", label: "Something's wrong?" },
  { value: "feedback", label: "Feedback" },
  { value: "followups", label: "Follow-ups" },
  { value: "calendar-downloads", label: "Calendar downloads" },
  { value: "visits", label: "Visits" },
  { value: "suggestion-runs", label: "Plan attempts" },
  { value: "ai-runs", label: "AI calls" },
] as const;

export type ExportTable = (typeof EXPORT_TABLES)[number]["value"];

export function isExportTable(value: string): value is ExportTable {
  return EXPORT_TABLES.some((table) => table.value === value);
}
