export type AiHelpfulValue = "up" | "down";

export const AI_HELPFUL_QUESTION = "Was this helpful?";

export function isAiHelpfulValue(value: string): value is AiHelpfulValue {
  return value === "up" || value === "down";
}

// The vote shown on a card or answer: the customer's own saved choice.
export type AiHelpfulState = {
  value: AiHelpfulValue | null;
  error: string | null;
};
