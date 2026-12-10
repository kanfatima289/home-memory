// Heuristic check for personal details in free text. It only rejects shapes
// that clearly look like contact details or a home address, so ordinary notes
// about a job still pass.
export const PERSONAL_DATA_MESSAGE =
  "That looks like personal details. Please remove them and try again.";

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const STREET_SUFFIX =
  "(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr|court|ct|boulevard|blvd|place|pl|close|crescent|terrace|gardens|grove|square|nagar|colony|layout)";

// A house number, at least one street-name word, then a street suffix.
const STREET_ADDRESS_PATTERN = new RegExp(
  `\\b\\d{1,5}[a-z]?\\s+(?:[a-z0-9.'-]+\\s+){1,4}(?<!the )${STREET_SUFFIX}\\b`,
  "i",
);

// Flat 4B, Apartment 12, Plot 7, House No 3.
const UNIT_ADDRESS_PATTERN =
  /\b(?:flat|apartment|apt|plot|door|building)\s*(?:no\.?|number)?\s*\d{1,4}[a-z]?\b|\b(?:house|h)\.?\s*(?:no\.?|number)\s*\d{1,4}[a-z]?\b/i;

// A house number next to a 6-digit PIN, or an explicit PIN code.
const PIN_WITH_HOUSE_PATTERN =
  /\b\d{1,5}[a-z]?\s*[,-]\s*(?:pin\s*(?:code)?\s*[:\-]?\s*)?\d{6}\b|\bpin\s*(?:code)?\s*[:\-]?\s*\d{6}\b/i;

const DATE_PATTERN = /\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}-\d{1,2}-\d{4}\b/g;

const DIGIT_RUN_PATTERN = /[+\d][\d\s()+-]*/g;

function hasPhoneNumber(value: string): boolean {
  const withoutDates = value.replace(DATE_PATTERN, " ");

  for (const match of withoutDates.matchAll(DIGIT_RUN_PATTERN)) {
    if (match[0].replace(/\D/g, "").length >= 7) {
      return true;
    }
  }

  return false;
}

export function hasPersonalData(value: string): boolean {
  const text = value.trim();

  if (text.length === 0) {
    return false;
  }

  return (
    EMAIL_PATTERN.test(text) ||
    hasPhoneNumber(text) ||
    STREET_ADDRESS_PATTERN.test(text) ||
    UNIT_ADDRESS_PATTERN.test(text) ||
    PIN_WITH_HOUSE_PATTERN.test(text)
  );
}
