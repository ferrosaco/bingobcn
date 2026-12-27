import { NextResponse } from "next/server";

import { LATEST_EVENT_YEAR } from "@/data/event-years";
import { sendAppPush, sendPush } from "@/lib/server/push";
import { announcePushBody, hitPushBody, ownHitPushBody, PUSH_TITLE } from "@/lib/server/push-copy";
import { followerIds, refreshPublishedHits } from "@/lib/server/store";
import es from "@/i18n/es.json";

async function notifyHits(editorial: string) {
  const found = await refreshPublishedHits(LATEST_EVENT_YEAR, editorial);
  let apps = 0;
  for (const item of found) {
    const own = { title: PUSH_TITLE, body: ownHitPushBody(item.newHits) };
    await sendPush([item.userId], own);
    apps += await sendAppPush([item.userId], own);
    const followers = await followerIds(item.userId);
    if (followers.length === 0) continue;
    const followed = { title: PUSH_TITLE, body: hitPushBody(item.username, item.newHits) };
    await sendPush(followers, followed);
    apps += await sendAppPush(followers, followed);
  }
  return { hits: found.length, apps };
}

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
    const hits = await notifyHits(editorial);
    return NextResponse.json({ sent, apps: apps + hits.apps, hits: hits.hits });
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
