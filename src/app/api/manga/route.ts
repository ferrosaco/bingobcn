import { NextResponse } from "next/server";

import { foldTitle, mangaDetail, searchWorks, type AnilistDetail } from "@/lib/anilist";
import { cachedAnilistId, cachedMangaDetail, storeMangaDetail, workForTitle } from "@/lib/server/covers";
import { LATEST_EVENT_YEAR } from "@/data/event-years";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const title = url.searchParams.get("title")?.trim() ?? "";
  try {
    let mediaId = Number.isInteger(id) && id > 0 ? id : 0;
    if (!mediaId && title) {
      mediaId = (await cachedAnilistId(title)) ?? 0;
    }
    if (!mediaId && title) {
      const cachedWork = await workForTitle(LATEST_EVENT_YEAR, title);
      mediaId = cachedWork.anilistId ?? 0;
    }
    if (!mediaId && title) {
      const works = await searchWorks(title);
      const needle = foldTitle(title);
      const match =
        works
          .filter((work) => foldTitle(work.title) === needle || foldTitle(work.romaji) === needle)
          .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))[0] ?? null;
      mediaId = match?.id ?? 0;
    }
    if (!mediaId) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    const cached = await cachedMangaDetail<AnilistDetail>(mediaId);
    if (cached) {
      return NextResponse.json(
        { manga: cached },
        { headers: { "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400" } },
      );
    }
    const detail = await mangaDetail(mediaId);
    if (!detail) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    await storeMangaDetail(mediaId, detail);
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
