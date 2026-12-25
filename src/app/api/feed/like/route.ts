import { NextResponse } from "next/server";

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
  try {
    await setLike(user.id, body.targetType, body.targetId, body.like !== false);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido dar like." },
      { status: 400 },
    );
  }
}
