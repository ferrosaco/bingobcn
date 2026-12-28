import { NextResponse } from "next/server";

import { sessionCookie } from "@/lib/server/session";
import { accountsReady, createPasswordUser, createSession } from "@/lib/server/store";

export async function POST(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const body = (await request.json()) as {
    username?: string;
    password?: string;
    language?: string;
    ageConfirmed?: boolean;
  };
  if (body.ageConfirmed !== true) {
    return NextResponse.json({ error: "Marca que tienes 14 años o más para crear la cuenta." }, { status: 400 });
  }
  try {
    const user = await createPasswordUser(body.username ?? "", body.password ?? "", body.language ?? "es");
    const token = await createSession(user.id);
    const response = NextResponse.json({ user });
    response.headers.set("Set-Cookie", sessionCookie(token));
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido crear la cuenta." },
      { status: 400 },
    );
  }
}
