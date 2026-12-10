import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "hm_admin";
export const ADMIN_COOKIE_PATH = "/admin";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function expectedToken(): string | null {
  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    return null;
  }

  return createHash("sha256")
    .update(`home-memory-admin-v1:${password}`)
    .digest("hex");
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function passwordMatches(input: string): boolean {
  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    return false;
  }

  return timingSafeEqual(digest(input), digest(password));
}

export async function isAdminSession(): Promise<boolean> {
  const expected = expectedToken();

  if (!expected) {
    return false;
  }

  const actual = (await cookies()).get(ADMIN_COOKIE)?.value;

  if (!actual) {
    return false;
  }

  return timingSafeEqual(digest(actual), digest(expected));
}

export async function signInAdmin(): Promise<boolean> {
  const token = expectedToken();

  if (!token) {
    return false;
  }

  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: ADMIN_COOKIE_PATH,
    maxAge: COOKIE_MAX_AGE,
  });

  return true;
}

export async function signOutAdmin(): Promise<void> {
  (await cookies()).set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: ADMIN_COOKIE_PATH,
    maxAge: 0,
  });
}
