import { editionFor, isEventYear } from "@/data/event-years";
import { searchManga } from "@/lib/anilist";
import { kvGet, kvSet } from "@/lib/server/store";

type CoverHit = { coverUrl: string | null; anilistId: number | null };

function catalogMatch(year: number, title: string) {
  if (!isEventYear(year)) return null;
  return (
    editionFor(year).licenses.find(
      (item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"),
    ) ?? null
  );
}

export async function workForTitle(year: number, title: string): Promise<CoverHit> {
  const clean = title.trim();
  if (!clean) return { coverUrl: null, anilistId: null };
  const catalog = catalogMatch(year, clean);
  const key = `anilist-work:${clean.toLocaleLowerCase("es")}`;
  const cached = await kvGet<CoverHit | string>(key);
  if (cached && typeof cached === "object" && "coverUrl" in cached) {
    return {
      coverUrl: catalog?.coverUrl ?? cached.coverUrl,
      anilistId: cached.anilistId,
    };
  }
  if (typeof cached === "string" && cached) {
    return { coverUrl: catalog?.coverUrl ?? cached, anilistId: null };
  }
  try {
    const works = await searchManga(clean);
    const needle = clean.toLocaleLowerCase("es");
    const match =
      works.find(
        (work) =>
          work.title.trim().toLocaleLowerCase("es") === needle ||
          work.romaji.trim().toLocaleLowerCase("es") === needle,
      ) ?? works[0];
    const hit = { coverUrl: match?.coverUrl ?? null, anilistId: match?.id ?? null };
    if (hit.coverUrl || hit.anilistId) await kvSet(key, hit, Date.now() + 1000 * 60 * 60 * 24 * 30);
    return { coverUrl: catalog?.coverUrl ?? hit.coverUrl, anilistId: hit.anilistId };
  } catch {
    return { coverUrl: catalog?.coverUrl ?? null, anilistId: null };
  }
}

export async function coverForTitle(year: number, title: string): Promise<string | null> {
  return (await workForTitle(year, title)).coverUrl;
}

export async function coversForTitles(year: number, titles: string[]): Promise<(string | null)[]> {
  const works = await worksForTitles(year, titles);
  return works.map((work) => work.coverUrl);
}

export async function worksForTitles(year: number, titles: string[]): Promise<CoverHit[]> {
  const unique = [...new Set(titles.map((title) => title.trim()).filter(Boolean))];
  const found = new Map<string, CoverHit>();
  for (const title of unique) {
    found.set(title.toLocaleLowerCase("es"), await workForTitle(year, title));
  }
  return titles.map((title) => found.get(title.trim().toLocaleLowerCase("es")) ?? { coverUrl: null, anilistId: null });
}

export function catalogWish(year: number, title: string, editorial: string) {
  const match = catalogMatch(year, title);
  return {
    title: title.trim(),
    editorial: editorial.trim() || match?.editorial?.trim() || "",
    coverUrl: match?.coverUrl ?? null,
  };
}
