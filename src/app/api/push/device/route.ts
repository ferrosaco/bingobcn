import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { savePushDevice } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function POST(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  const body = (await request.json()) as { token?: string; platform?: string };
  const platform = body.platform === "android" ? "android" : body.platform === "ios" ? "ios" : null;
  const raw = body.token?.trim() ?? "";
  const token = platform === "ios" ? raw.replace(/[<>\s]/g, "") : raw;
  if (!token || token.length > 4096 || !platform) {
    return NextResponse.json({ error: "Falta la suscripción." }, { status: 400 });
  }
  const user = await currentUser();
  await savePushDevice(token, platform, user?.id ?? null);
  return NextResponse.json({ ok: true });
}
