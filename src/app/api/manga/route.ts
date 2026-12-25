import { NextResponse } from "next/server";

import { LATEST_EVENT_YEAR } from "@/data/event-years";
import { foldTitle, isAnimeFormat, mangaDetail, searchWorks, type AnilistDetail } from "@/lib/anilist";
import { cachedAnilistId, cachedMangaDetail, storeMangaDetail, workForTitle } from "@/lib/server/covers";

async function mangaIdForTitle(title: string): Promise<number> {
  const cached = (await cachedAnilistId(title)) ?? 0;
  if (cached) {
    const detail = await cachedMangaDetail<AnilistDetail>(cached);
    if (!detail || !isAnimeFormat(detail.format)) return cached;
  }
  const cachedWork = await workForTitle(LATEST_EVENT_YEAR, title);
  if (cachedWork.anilistId) return cachedWork.anilistId;
  const works = await searchWorks(title);
  const needle = foldTitle(title);
  const match =
    works
      .filter((work) => foldTitle(work.title) === needle || foldTitle(work.romaji) === needle)
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))[0] ?? null;
  return match?.id ?? 0;
}

async function mangaFicha(id: number, title: string): Promise<AnilistDetail | null> {
  const cached = await cachedMangaDetail<AnilistDetail>(id);
  const detail = cached ?? (await mangaDetail(id));
  if (!detail) return null;
  if (!isAnimeFormat(detail.format)) {
    if (!cached) await storeMangaDetail(id, detail);
    return detail;
  }
  const mangaId = await mangaIdForTitle(title || detail.romaji || detail.title);
  if (!mangaId || mangaId === id) {
    if (!cached) await storeMangaDetail(id, detail);
    return detail;
  }
  return mangaFicha(mangaId, title);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const title = url.searchParams.get("title")?.trim() ?? "";
  try {
    let mediaId = Number.isInteger(id) && id > 0 ? id : 0;
    if (!mediaId && title) mediaId = await mangaIdForTitle(title);
    if (!mediaId) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    const detail = await mangaFicha(mediaId, title);
    if (!detail) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    return NextResponse.json(
      { manga: detail },
      { headers: { "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido leer AniList." },
      { status: 502 },
    );
  }
}
