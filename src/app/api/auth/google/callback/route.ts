import { NextResponse } from "next/server";

import { sessionCookie } from "@/lib/server/session";
import { accountsReady, createSession, upsertSocialUser } from "@/lib/server/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!accountsReady()) return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  const code = url.searchParams.get("code");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  const token = (await tokenResponse.json()) as { access_token?: string };
  if (!token.access_token) return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!profileResponse.ok) return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  const profile = (await profileResponse.json()) as { sub?: string; name?: string };
  if (!profile.sub) return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  const cookie = request.headers.get("cookie") ?? "";
  const langMatch = /(?:^|;\s*)bingo-lang=([^;]+)/.exec(cookie);
  const user = await upsertSocialUser({
    username: (profile.name || "jugador").toLocaleLowerCase("es"),
    displayName: profile.name || "Jugador",
    googleId: profile.sub,
    language: langMatch?.[1] ? decodeURIComponent(langMatch[1]) : "es",
  });
  const session = await createSession(user.id);
  const response = NextResponse.redirect(new URL(user.created ? "/?cuenta=idioma" : "/", url.origin));
  response.headers.set("Set-Cookie", sessionCookie(session));
  return response;
}
