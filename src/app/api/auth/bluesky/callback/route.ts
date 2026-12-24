import { NextResponse } from "next/server";

import { blueskyClient, blueskyProfile } from "@/lib/server/bluesky";
import { sessionCookie } from "@/lib/server/session";
import { createSession, upsertSocialUser } from "@/lib/server/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const { session } = await blueskyClient(url.origin).callback(url.searchParams);
    const profile = await blueskyProfile(session.did);
    const user = await upsertSocialUser({
      username: profile.handle || session.did,
      displayName: profile.name || profile.handle || "Bluesky",
      blueskyDid: session.did,
    });
    const token = await createSession(user.id);
    const response = NextResponse.redirect(new URL("/", url.origin));
    response.headers.set("Set-Cookie", sessionCookie(token));
    return response;
  } catch {
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
}
