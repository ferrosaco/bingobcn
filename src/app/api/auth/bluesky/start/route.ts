import { NextResponse } from "next/server";

import { blueskyClient } from "@/lib/server/bluesky";
import { createBlueskyHandoff, handoffCookie } from "@/lib/server/bluesky-handoff";
import { accountsReady } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function POST(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const url = new URL(request.url);
  try {
    const handoff = await createBlueskyHandoff();
    const redirect = await blueskyClient(url.origin).authorize("https://bsky.social", {
      scope: "atproto",
      state: handoff,
    });
    const response = NextResponse.json({ handoff, redirect: redirect.toString() });
    response.headers.set("Set-Cookie", handoffCookie(handoff));
    return response;
  } catch {
    return NextResponse.json({ error: "No se ha podido entrar con Bluesky." }, { status: 502 });
  }
}
