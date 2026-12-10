// The Gemini model and endpoint are shared by the plan, Something's wrong? and
// to-do features. Override the model with GEMINI_MODEL without editing code.
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export const GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

export function geminiEndpoint(): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
}

export type GeminiRequestFailure = "network" | "timeout";

export class GeminiRequestError extends Error {
  readonly kind: GeminiRequestFailure;

  constructor(kind: GeminiRequestFailure, message: string) {
    super(message);
    this.name = "GeminiRequestError";
    this.kind = kind;
  }
}

const RETRY_DELAY_MS = 1000;

// Two attempts fit inside a 60 second route limit: 25s + 1s + 25s.
const ATTEMPT_TIMEOUT_MS = 25_000;

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Retries once after a second only for a network error, a timeout, or an HTTP
// 429/5xx. Other statuses are returned straight away for the caller to report.
export async function fetchGeminiWithRetry(
  apiKey: string,
  body: unknown,
  timeoutMs = ATTEMPT_TIMEOUT_MS,
): Promise<Response> {
  const endpoint = geminiEndpoint();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response: Response;

    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch (error) {
      if (attempt === 0) {
        await wait(RETRY_DELAY_MS);
        continue;
      }

      const name = error instanceof Error ? error.name : "";
      const timedOut = name === "TimeoutError" || name === "AbortError";

      throw new GeminiRequestError(
        timedOut ? "timeout" : "network",
        timedOut
          ? "The AI service timed out."
          : "Could not reach the AI service.",
      );
    }

    if (attempt === 0 && isRetryableStatus(response.status)) {
      await wait(RETRY_DELAY_MS);
      continue;
    }

    return response;
  }

  throw new GeminiRequestError("network", "Could not reach the AI service.");
}
