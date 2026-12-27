import { NextResponse } from "next/server";

import { blueskyClient, blueskyProfile } from "@/lib/server/bluesky";
import { finishBlueskyHandoff, isBlueskyHandoff } from "@/lib/server/bluesky-handoff";
import { sessionCookie } from "@/lib/server/session";
import { createSession, upsertSocialUser } from "@/lib/server/store";

function callbackAppState(error: unknown): string | null {
  if (!error || typeof error !== "object" || !("state" in error)) return null;
  return typeof error.state === "string" ? error.state : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const { session, state } = await blueskyClient(url.origin).callback(url.searchParams);
    const profile = await blueskyProfile(session.did);
    const cookie = request.headers.get("cookie") ?? "";
    const langMatch = /(?:^|;\s*)bingo-lang=([^;]+)/.exec(cookie);
    const user = await upsertSocialUser({
      username: profile.handle || session.did,
      displayName: profile.handle || session.did,
      blueskyDid: session.did,
      language: langMatch?.[1] ? decodeURIComponent(langMatch[1]) : "es",
    });
    const token = await createSession(user.id);
    if (isBlueskyHandoff(state)) {
      await finishBlueskyHandoff(state, { token, created: user.created });
      const response = NextResponse.redirect(new URL("/entrar/bluesky", url.origin));
      response.headers.set("Set-Cookie", sessionCookie(token));
      return response;
    }
    const response = NextResponse.redirect(new URL(user.created ? "/?cuenta=idioma" : "/", url.origin));
    response.headers.set("Set-Cookie", sessionCookie(token));
    return response;
  } catch (error) {
    const state = callbackAppState(error);
    if (isBlueskyHandoff(state)) {
      await finishBlueskyHandoff(state, { error: true });
      return NextResponse.redirect(new URL("/entrar/bluesky?error=1", url.origin));
    }
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
}
