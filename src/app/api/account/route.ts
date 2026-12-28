import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { clearSessionCookie, currentUser, SESSION_COOKIE, sessionCookie } from "@/lib/server/session";
import { accountsReady, deleteAccount, deleteSession, touchSession } from "@/lib/server/store";
import { vapidPublicKey } from "@/lib/server/push";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function GET() {
  const user = await currentUser();
  const response = NextResponse.json({
    ready: accountsReady(),
    user,
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    bluesky: true,
    push: Boolean(vapidPublicKey()),
    vapidPublicKey: vapidPublicKey(),
  });
  if (user) {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (token && (await touchSession(token))) {
      response.headers.set("Set-Cookie", sessionCookie(token));
    }
  }
  return response;
}

export async function DELETE(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para borrar la cuenta." }, { status: 401 });
  const jar = await cookies();
  await deleteAccount(user.id);
  await deleteSession(jar.get(SESSION_COOKIE)?.value);
  const response = NextResponse.json({ ok: true });
  response.headers.set("Set-Cookie", clearSessionCookie());
  return response;
}
