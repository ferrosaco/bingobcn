import { NextResponse } from "next/server";

import { accountsReady } from "@/lib/server/store";

export async function GET(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.json({ error: "Google todavía no está configurado." }, { status: 503 });
  }
  const origin = new URL(request.url).origin;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", `${origin}/api/auth/google/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile");
  url.searchParams.set("prompt", "select_account");
  return NextResponse.redirect(url);
}
