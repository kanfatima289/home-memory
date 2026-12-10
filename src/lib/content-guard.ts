/**
 * Words and symbols the app must never show, even if an AI model returns them.
 * Kept in one place so reminder validation and problem analysis stay in sync.
 */
export const BANNED_CONTENT_PATTERN =
  /[₹$€£]|\b(price|prices|pricing|fee|fees|discount|discounts|coupon|coupons|offer|offers|membership|memberships|urban\s*company)\b/i;

export function hasBannedContent(value: string): boolean {
  return BANNED_CONTENT_PATTERN.test(value);
}
