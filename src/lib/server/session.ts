import { cookies } from "next/headers";

import { userFromSession, type PublicUser } from "@/lib/server/store";

export const SESSION_COOKIE = "bingobcn_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 400;

export async function currentUser(): Promise<PublicUser | null> {
  const jar = await cookies();
  return userFromSession(jar.get(SESSION_COOKIE)?.value);
}

export function sessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SEC}${secure}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
