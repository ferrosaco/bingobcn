import { NextResponse } from "next/server";

import { takeBlueskyHandoff } from "@/lib/server/bluesky-handoff";
import { sessionCookie } from "@/lib/server/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const saved = await takeBlueskyHandoff(id);
  if (!saved || saved.status !== "ready" || !saved.token) {
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
  const response = NextResponse.redirect(new URL(saved.created ? "/?cuenta=idioma" : "/", url.origin));
  response.headers.set("Set-Cookie", sessionCookie(saved.token));
  return response;
}
