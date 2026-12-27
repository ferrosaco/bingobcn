import { NextResponse } from "next/server";

import { followPushBody, PUSH_TITLE } from "@/lib/server/push-copy";
import { sendAppPush } from "@/lib/server/push";
import { currentUser } from "@/lib/server/session";
import { setFollow } from "@/lib/server/store";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para seguir a alguien." }, { status: 401 });
  const body = (await request.json()) as { username?: string; follow?: boolean };
  try {
    const result = await setFollow(user.id, body.username ?? "", body.follow !== false);
    if (result.created) {
      await sendAppPush([result.followeeId], (lang) => ({
        title: PUSH_TITLE,
        body: followPushBody(user.username, lang),
      }));
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido actualizar." },
      { status: 400 },
    );
  }
}
