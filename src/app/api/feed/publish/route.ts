import { NextResponse } from "next/server";

import { editionFor, isEventYear, LATEST_EVENT_YEAR } from "@/data/event-years";
import type { Lang } from "@/i18n/translate";
import { CELL_COUNT } from "@/lib/board";
import { scoreBoard } from "@/lib/score";
import { sendAppPush, sendPush } from "@/lib/server/push";
import { hitPushBody, ownHitPushBody, PUSH_TITLE } from "@/lib/server/push-copy";
import { currentUser } from "@/lib/server/session";
import { accountsReady, deletePublishedBoards, followerIds, publishBoard } from "@/lib/server/store";

function cleanCoverUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const cover = new URL(value);
    if (
      cover.protocol === "https:" &&
      cover.hostname === "s4.anilist.co" &&
      cover.pathname.startsWith("/file/anilistcdn/media/manga/")
    ) {
      return cover.toString();
    }
  } catch {
    return "";
  }
  return "";
}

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
    coverUrls?: unknown;
    anilistIds?: unknown;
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
  const coverUrls = Array.isArray(body.coverUrls) ? body.coverUrls.map((item) => cleanCoverUrl(item)) : [];
  const anilistIds = Array.isArray(body.anilistIds)
    ? body.anilistIds.map((item) => (typeof item === "number" && Number.isInteger(item) && item > 0 ? item : null))
    : [];
  if (sources.some((item) => item === "custom")) {
    return NextResponse.json({ error: "Los bingos con fotos propias no se pueden publicar." }, { status: 400 });
  }
  if (titles.length !== CELL_COUNT || titles.some((title) => !title.trim())) {
    return NextResponse.json({ error: "Para subir el bingo hacen falta los 25 títulos." }, { status: 400 });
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
    coverUrls,
    anilistIds,
    score: verdict.total,
    hits,
  });
  if (newHits.length > 0) {
    const followers = await followerIds(user.id);
    const payload = (lang: Lang) => ({
      title: PUSH_TITLE,
      body: hitPushBody(user.username, newHits, lang),
    });
    await sendPush(followers, payload);
    await sendAppPush(followers, payload);
    const own = (lang: Lang) => ({
      title: PUSH_TITLE,
      body: ownHitPushBody(newHits, lang),
    });
    await sendPush([user.id], own);
    await sendAppPush([user.id], own);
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
