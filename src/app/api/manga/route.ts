import { NextResponse } from "next/server";

import { foldTitle, mangaDetail, searchWorks } from "@/lib/anilist";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const title = url.searchParams.get("title")?.trim() ?? "";
  try {
    let mediaId = Number.isInteger(id) && id > 0 ? id : 0;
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
    const detail = await mangaDetail(mediaId);
    if (!detail) return NextResponse.json({ error: "No hay ficha de ese manga." }, { status: 404 });
    return NextResponse.json({ manga: detail });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se ha podido leer AniList." },
      { status: 502 },
    );
  }
}
