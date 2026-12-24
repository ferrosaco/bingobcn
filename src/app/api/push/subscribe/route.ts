import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { savePush } from "@/lib/server/store";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para activar los avisos." }, { status: 401 });
  const body = (await request.json()) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  if (!body.endpoint || !body.keys?.p256dh || !body.keys.auth) {
    return NextResponse.json({ error: "Falta la suscripción." }, { status: 400 });
  }
  await savePush(user.id, body.endpoint, { p256dh: body.keys.p256dh, auth: body.keys.auth });
  return NextResponse.json({ ok: true });
}
