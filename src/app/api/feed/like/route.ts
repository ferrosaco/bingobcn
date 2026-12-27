import { NextResponse } from "next/server";

import { likePushBody, PUSH_TITLE } from "@/lib/server/push-copy";
import { sendAppPush } from "@/lib/server/push";
import { currentUser } from "@/lib/server/session";
import { accountsReady, setLike } from "@/lib/server/store";

export async function POST(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para dar like." }, { status: 401 });
  const body = (await request.json()) as { targetType?: "board" | "post"; targetId?: string; like?: boolean };
  if ((body.targetType !== "board" && body.targetType !== "post") || !body.targetId) {
    return NextResponse.json({ error: "Falta la publicación." }, { status: 400 });
  }
  const targetType = body.targetType;
  try {
    const result = await setLike(user.id, targetType, body.targetId, body.like !== false);
    if (result.created) {
      await sendAppPush([result.ownerId], (lang) => ({
        title: PUSH_TITLE,
        body: likePushBody(user.username, targetType, lang),
      }));
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido dar like." },
      { status: 400 },
    );
  }
}
