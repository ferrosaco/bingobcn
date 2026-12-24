import { NextResponse } from "next/server";

import { sendPush } from "@/lib/server/push";

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const body = (await request.json()) as { title?: string; editorial?: string };
  const title = body.title?.trim();
  if (!title) return NextResponse.json({ error: "Falta el título." }, { status: 400 });
  const sent = await sendPush("all", {
    title: "Nueva licencia",
    body: body.editorial ? `${title} · ${body.editorial}` : title,
  });
  return NextResponse.json({ sent });
}
