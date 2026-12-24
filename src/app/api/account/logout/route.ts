import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { clearSessionCookie, SESSION_COOKIE } from "@/lib/server/session";
import { deleteSession } from "@/lib/server/store";

export async function POST() {
  const jar = await cookies();
  await deleteSession(jar.get(SESSION_COOKIE)?.value);
  const response = NextResponse.json({ ok: true });
  response.headers.set("Set-Cookie", clearSessionCookie());
  return response;
}
