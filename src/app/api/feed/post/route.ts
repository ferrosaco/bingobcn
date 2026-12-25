import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { accountsReady, deleteFeedItem } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function DELETE(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para borrar tu publicación." }, { status: 401 });
  const body = (await request.json()) as { feedKind?: "board" | "wishlist"; id?: string };
  if ((body.feedKind !== "board" && body.feedKind !== "wishlist") || !body.id) {
    return NextResponse.json({ error: "Falta la publicación." }, { status: 400 });
  }
  try {
    await deleteFeedItem(user.id, body.feedKind, body.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido borrar." },
      { status: 400 },
    );
  }
}
