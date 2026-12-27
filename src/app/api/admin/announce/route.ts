import { NextResponse } from "next/server";

import { sendAppPush, sendPush } from "@/lib/server/push";
import { announcePushBody, PUSH_TITLE } from "@/lib/server/push-copy";
import es from "@/i18n/es.json";

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const body = (await request.json()) as { title?: string; editorial?: string; text?: string };
  const custom = body.text?.trim();
  const title = body.title?.trim();
  const editorial = body.editorial?.trim();

  if (custom) {
    const payload = { title: title || PUSH_TITLE, body: custom };
    const sent = await sendPush("all", payload);
    const apps = await sendAppPush("all", payload);
    return NextResponse.json({ sent, apps });
  }

  if (editorial && !title) {
    const payload = { title: PUSH_TITLE, body: announcePushBody(editorial) };
    const sent = await sendPush("all", payload);
    const apps = await sendAppPush("all", payload);
    return NextResponse.json({ sent, apps });
  }

  if (!title) return NextResponse.json({ error: "Falta el título." }, { status: 400 });
  const payload = {
    title: es["push.newLicense"],
    body: editorial ? `${title} · ${editorial}` : title,
  };
  const sent = await sendPush("all", payload);
  const apps = await sendAppPush("all", payload);
  return NextResponse.json({ sent, apps });
}
