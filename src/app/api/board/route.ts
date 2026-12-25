import { NextResponse } from "next/server";

import { isEventYear } from "@/data/event-years";
import { repairBoardCovers } from "@/lib/server/covers";
import { currentUser } from "@/lib/server/session";
import { accountsReady, readAccountBoard, saveAccountBoard, type CoverSource } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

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

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para ver tu bingo guardado." }, { status: 401 });
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const board = await readAccountBoard(user.id, year);
  if (!board) return NextResponse.json({ board });
  const repaired = await repairBoardCovers(year, board.titles, board.coverUrls, board.anilistIds);
  return NextResponse.json({ board: { ...board, coverUrls: repaired.coverUrls, anilistIds: repaired.anilistIds } });
}

export async function PUT(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para guardar tu bingo." }, { status: 401 });
  const body = (await request.json()) as {
    year?: number;
    titles?: unknown;
    editorials?: unknown;
    sources?: unknown;
    coverUrls?: unknown;
    anilistIds?: unknown;
    score?: unknown;
    updatedAt?: unknown;
  };
  const year = Number(body.year);
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const titles = Array.isArray(body.titles) ? body.titles.map((item) => String(item ?? "")).slice(0, 25) : [];
  const editorials = Array.isArray(body.editorials) ? body.editorials.map((item) => String(item ?? "")).slice(0, 25) : [];
  const sources = Array.isArray(body.sources)
    ? body.sources.map((item): CoverSource => (item === "anilist" ? "anilist" : null)).slice(0, 25)
    : [];
  const coverUrls = Array.isArray(body.coverUrls) ? body.coverUrls.map((item) => cleanCoverUrl(item)).slice(0, 25) : [];
  const anilistIds = Array.isArray(body.anilistIds)
    ? body.anilistIds.map((item) => (typeof item === "number" && Number.isInteger(item) && item > 0 ? item : null)).slice(0, 25)
    : [];
  const score = typeof body.score === "string" ? body.score.slice(0, 40) : "";
  const updatedAt = typeof body.updatedAt === "string" && body.updatedAt ? body.updatedAt : new Date().toISOString();
  await saveAccountBoard(user.id, year, {
    titles,
    editorials,
    sources,
    coverUrls,
    anilistIds,
    score,
    updatedAt,
  });
  return NextResponse.json({ ok: true, updatedAt });
}
