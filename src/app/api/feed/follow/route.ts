import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { setFollow } from "@/lib/server/store";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para seguir a alguien." }, { status: 401 });
  const body = (await request.json()) as { username?: string; follow?: boolean };
  try {
    await setFollow(user.id, body.username ?? "", body.follow !== false);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido actualizar." },
      { status: 400 },
    );
  }
}
