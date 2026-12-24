import { NextResponse } from "next/server";

import { sessionCookie } from "@/lib/server/session";
import { accountsReady, createSession, findPasswordUser } from "@/lib/server/store";

export async function POST(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const body = (await request.json()) as { username?: string; password?: string };
  const user = await findPasswordUser(body.username ?? "", body.password ?? "");
  if (!user) return NextResponse.json({ error: "Usuario o contraseña incorrectos." }, { status: 401 });
  const token = await createSession(user.id);
  const response = NextResponse.json({ user });
  response.headers.set("Set-Cookie", sessionCookie(token));
  return response;
}
