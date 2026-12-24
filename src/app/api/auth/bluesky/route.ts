import { NextResponse } from "next/server";

import { blueskyClient } from "@/lib/server/bluesky";
import { accountsReady } from "@/lib/server/store";

export async function GET(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const url = new URL(request.url);
  const handle = url.searchParams.get("handle")?.trim();
  if (!handle) return NextResponse.json({ error: "Escribe tu usuario de Bluesky." }, { status: 400 });
  try {
    const redirect = await blueskyClient(url.origin).authorize(handle, { scope: "atproto" });
    return NextResponse.redirect(redirect);
  } catch {
    return NextResponse.redirect(new URL("/?cuenta=error", url.origin));
  }
}
