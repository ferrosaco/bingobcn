import { NextResponse } from "next/server";

import { foldTitle, isAnimeFormat, mangaDetail, mangaFormatRank, searchManga, type AnilistDetail } from "@/lib/anilist";
import { cachedAnilistId, cachedMangaDetail, catalogAnilistId, staleMangaDetail, storeMangaDetail } from "@/lib/server/covers";
import { volumesForTitle } from "@/lib/server/volumes";

async function loadDetail(id: number): Promise<AnilistDetail | null> {
  const cached = await cachedMangaDetail<AnilistDetail>(id);
  if (cached) return cached;
  try {
    const detail = await mangaDetail(id);
    if (detail && !isAnimeFormat(detail.format)) await storeMangaDetail(id, detail);
    return detail;
  } catch (error) {
    const stale = await staleMangaDetail<AnilistDetail>(id);
    if (stale) return stale;
    throw error;
  }
}

async function mangaIdForTitle(title: string): Promise<number> {
  const catalogId = catalogAnilistId(title);
  if (catalogId) return catalogId;
  const cached = (await cachedAnilistId(title)) ?? 0;
  if (cached) {
    const detail = await loadDetail(cached);
    if (detail && !isAnimeFormat(detail.format)) return cached;
  }
  const works = await searchManga(title);
  const needle = foldTitle(title);
  const match =
    works
      .filter((work) => foldTitle(work.title) === needle || foldTitle(work.romaji) === needle)
      .sort((a, b) => mangaFormatRank(b.format) - mangaFormatRank(a.format) || (b.popularity ?? 0) - (a.popularity ?? 0))[0] ??
    null;
  return match?.id ?? 0;
}

function mangaRelationId(detail: AnilistDetail): number {
  const manga = detail.relations.filter((edge) => edge.type === "MANGA" && edge.id && !isAnimeFormat(edge.format));
  const source = manga.find((edge) => edge.relation === "SOURCE");
  const adaptation = manga.find((edge) => edge.relation === "ADAPTATION");
  return source?.id ?? adaptation?.id ?? manga[0]?.id ?? 0;
}

async function withVolumes(detail: AnilistDetail): Promise<AnilistDetail> {
  if (detail.volumes) return detail;
  const volumes =
    (await volumesForTitle(detail.romaji)) ??
    (detail.english ? await volumesForTitle(detail.english) : null) ??
    (await volumesForTitle(detail.title));
  if (!volumes) return detail;
  const filled = { ...detail, volumes };
  await storeMangaDetail(detail.id, filled);
  return filled;
}

async function mangaFicha(id: number, title: string, seen = new Set<number>()): Promise<AnilistDetail | null> {
  if (!id || seen.has(id)) return null;
  seen.add(id);
  const detail = await loadDetail(id);
  if (!detail) return null;
  if (!isAnimeFormat(detail.format)) return withVolumes(detail);
  const related = mangaRelationId(detail);
  if (related) return mangaFicha(related, title, seen);
  const mangaId = await mangaIdForTitle(title || detail.romaji || detail.english || detail.title);
  if (!mangaId || mangaId === id) return null;
  return mangaFicha(mangaId, title, seen);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const title = url.searchParams.get("title")?.trim() ?? "";
  try {
    const catalogId = title ? catalogAnilistId(title) : null;
    let mediaId = catalogId || (Number.isInteger(id) && id > 0 ? id : 0);
    if (mediaId) {
      const requested = await loadDetail(mediaId);
      if (requested && isAnimeFormat(requested.format) && title) {
        mediaId = (await mangaIdForTitle(title)) || mediaId;
      }
      const detail = await mangaFicha(mediaId, title);
      if (detail) {
        return NextResponse.json(
          { manga: detail },
          { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=86400" } },
        );
      }
    }
    if (title) mediaId = await mangaIdForTitle(title);
    if (!mediaId) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    const detail = await mangaFicha(mediaId, title);
    if (!detail) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    return NextResponse.json(
      { manga: detail },
      { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=86400" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido leer AniList." },
      { status: 502 },
    );
  }
}
