import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  isValidSessionId,
} from "./session-cookie";

export async function getSessionId(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return isValidSessionId(value) ? value : null;
}

export async function ensureSessionId(): Promise<string> {
  const existing = await getSessionId();
  if (existing) {
    return existing;
  }

  const id = crypto.randomUUID();
  (await cookies()).set(SESSION_COOKIE, id, SESSION_COOKIE_OPTIONS);
  return id;
}
