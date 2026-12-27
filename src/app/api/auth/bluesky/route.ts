import { NextResponse } from "next/server";

import { blueskyClient } from "@/lib/server/bluesky";
import { createBlueskyHandoff, handoffCookie } from "@/lib/server/bluesky-handoff";
import { accountsReady } from "@/lib/server/store";

export async function GET(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const url = new URL(request.url);
  const handle = url.searchParams.get("handle")?.trim() || "https://bsky.social";
  const fromApp = url.searchParams.get("app") === "1";
  try {
    if (!fromApp) {
      const redirect = await blueskyClient(url.origin).authorize(handle, { scope: "atproto" });
      return NextResponse.redirect(redirect);
    }
    const handoff = await createBlueskyHandoff();
    const redirect = await blueskyClient(url.origin).authorize(handle, { scope: "atproto", state: handoff });
    const response = NextResponse.redirect(redirect);
    response.headers.set("Set-Cookie", handoffCookie(handoff));
    return response;
  } catch {
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
}
