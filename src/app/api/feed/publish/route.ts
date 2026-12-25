import { NextResponse } from "next/server";

import { editionFor, isEventYear, LATEST_EVENT_YEAR } from "@/data/event-years";
import { scoreBoard } from "@/lib/score";
import { sendPush } from "@/lib/server/push";
import { currentUser } from "@/lib/server/session";
import { accountsReady, deletePublishedBoards, followerIds, publishBoard } from "@/lib/server/store";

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
  if (!user) return NextResponse.json({ error: "Entra para publicar tu bingo." }, { status: 401 });
  const body = (await request.json()) as {
    year?: number;
    titles?: string[];
    editorials?: string[];
    sources?: Array<"anilist" | "custom" | null>;
  };
  const year = Number(body.year);
  if (!isEventYear(year) || year !== LATEST_EVENT_YEAR) {
    return NextResponse.json({ error: "Solo se puede publicar el bingo del año más reciente." }, { status: 400 });
  }
  const titles = Array.isArray(body.titles) ? body.titles.map((item) => String(item ?? "")) : [];
  const editorials = Array.isArray(body.editorials) ? body.editorials.map((item) => String(item ?? "")) : [];
  const sources = Array.isArray(body.sources)
    ? body.sources.map((item) => (item === "anilist" || item === "custom" ? item : null))
    : [];
  if (sources.some((item) => item === "custom")) {
    return NextResponse.json({ error: "Los bingos con fotos propias no se pueden publicar." }, { status: 400 });
  }
  const edition = editionFor(year);
  const verdict = scoreBoard(titles, editorials, edition.licenses, edition.rules);
  const hits = titles.filter((title, index) => verdict.cells[index]?.hit && title.trim());
  const { board, newHits } = await publishBoard({
    user,
    year,
    titles,
    editorials,
    sources,
    score: verdict.total,
    hits,
  });
  if (newHits.length > 0) {
    const followers = await followerIds(user.id);
    await sendPush(followers, {
      title: "Bingo Barcelona",
      body: `${user.displayName} ha acertado ${newHits[0]}${newHits.length > 1 ? ` y ${newHits.length - 1} más` : ""}.`,
    });
  }
  return NextResponse.json({ board });
}

export async function DELETE(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para borrar tu bingo." }, { status: 401 });
  await deletePublishedBoards(user.id);
  return NextResponse.json({ ok: true });
}
