import { NextResponse } from "next/server";

import { isEventYear } from "@/data/event-years";
import { currentUser } from "@/lib/server/session";
import { accountsReady, publishWishlistPost } from "@/lib/server/store";

export async function POST(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para compartir tu lista." }, { status: 401 });
  const body = (await request.json()) as {
    year?: number;
    kind?: "created" | "added";
    title?: string;
    items?: { title?: string; editorial?: string }[];
  };
  const year = Number(body.year);
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  if (body.kind !== "created" && body.kind !== "added") {
    return NextResponse.json({ error: "Falta el tipo de aviso." }, { status: 400 });
  }
  const items = Array.isArray(body.items)
    ? body.items.map((item) => ({ title: String(item.title ?? ""), editorial: String(item.editorial ?? "") }))
    : [];
  const post = await publishWishlistPost({
    user,
    year,
    kind: body.kind,
    title: body.title?.trim() ?? "",
    items,
  });
  return NextResponse.json({ post });
}
