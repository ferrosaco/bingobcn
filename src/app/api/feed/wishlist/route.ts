import { NextResponse } from "next/server";

import { isEventYear, LATEST_EVENT_YEAR } from "@/data/event-years";
import { currentUser } from "@/lib/server/session";
import { accountsReady, deletePublishedWishlists, publishWishlistPost } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function POST(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para publicar tu lista." }, { status: 401 });
  const body = (await request.json()) as {
    year?: number;
    items?: { title?: string; editorial?: string }[];
  };
  const year = Number(body.year);
  if (!isEventYear(year) || year !== LATEST_EVENT_YEAR) {
    return NextResponse.json({ error: "Solo se puede publicar la lista del año más reciente." }, { status: 400 });
  }
  const items = Array.isArray(body.items)
    ? body.items.map((item) => ({ title: String(item.title ?? ""), editorial: String(item.editorial ?? "") }))
    : [];
  if (items.length === 0) return NextResponse.json({ error: "Añade algún título antes de publicar." }, { status: 400 });
  const post = await publishWishlistPost({
    user,
    year,
    kind: "created",
    title: items[0]?.title ?? "",
    items,
  });
  return NextResponse.json({ post });
}

export async function DELETE(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para borrar tu lista." }, { status: 401 });
  await deletePublishedWishlists(user.id);
  return NextResponse.json({ ok: true });
}
