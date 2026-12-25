import { NextResponse } from "next/server";

import { isEventYear } from "@/data/event-years";
import { currentUser } from "@/lib/server/session";
import { accountsReady, readAccountWishlist, saveAccountWishlist } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para ver tu lista guardada." }, { status: 401 });
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const saved = await readAccountWishlist(user.id, year);
  return NextResponse.json({ ids: saved?.ids ?? null, updatedAt: saved?.updatedAt ?? null });
}

export async function PUT(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para guardar tu lista." }, { status: 401 });
  const body = (await request.json()) as { year?: number; ids?: unknown; updatedAt?: unknown };
  const year = Number(body.year);
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const ids = Array.isArray(body.ids) ? body.ids.filter((item): item is string => typeof item === "string") : [];
  const updatedAt = typeof body.updatedAt === "string" && body.updatedAt ? body.updatedAt : new Date().toISOString();
  await saveAccountWishlist(user.id, year, ids, updatedAt);
  return NextResponse.json({ ok: true, updatedAt });
}
