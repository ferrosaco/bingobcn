import { NextResponse } from "next/server";

import { clearHandoffCookie, handoffFromRequest, takeBlueskyHandoff } from "@/lib/server/bluesky-handoff";
import { sessionCookie } from "@/lib/server/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const saved = await takeBlueskyHandoff(handoffFromRequest(request));
  if (!saved || saved.status !== "ready" || !saved.token) {
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
  const response = NextResponse.redirect(new URL(saved.created ? "/?cuenta=idioma" : "/", url.origin));
  response.headers.append("Set-Cookie", sessionCookie(saved.token));
  response.headers.append("Set-Cookie", clearHandoffCookie());
  return response;
}
