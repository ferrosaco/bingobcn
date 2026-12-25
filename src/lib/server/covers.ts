import { editionFor, EVENT_YEARS, isEventYear } from "@/data/event-years";
import { anilistIdFromCover, foldTitle, isAnimeCoverUrl, mangaFormatRank, searchWorks } from "@/lib/anilist";
import { kvGet, kvGetMany, kvGetStale, kvSet } from "@/lib/server/store";

type CoverHit = { coverUrl: string | null; anilistId: number | null };

const LOOKUP_CONCURRENCY = 3;

function catalogMatch(year: number, title: string) {
  if (!isEventYear(year)) return null;
  return (
    editionFor(year).licenses.find(
      (item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"),
    ) ?? null
  );
}

export function catalogAnilistId(title: string): number | null {
  const needle = title.trim().toLocaleLowerCase("es");
  if (!needle) return null;
  for (const year of EVENT_YEARS) {
    const match = editionFor(year).licenses.find((item) => item.title.trim().toLocaleLowerCase("es") === needle);
    const id = anilistIdFromCover(match?.coverUrl);
    if (id) return id;
  }
  return null;
}

function coverKey(title: string) {
  return `anilist-work-v3:${foldTitle(title)}`;
}

function usableCover(url: string | null | undefined): string | null {
  if (!url || isAnimeCoverUrl(url)) return null;
  return url;
}

function cachedHit(cached: CoverHit | string | null | undefined, catalogCover: string | null): CoverHit | null {
  if (cached && typeof cached === "object" && "coverUrl" in cached) {
    const coverUrl = usableCover(cached.coverUrl) ?? catalogCover;
    if (!coverUrl && !cached.anilistId) return null;
    if (isAnimeCoverUrl(cached.coverUrl)) return null;
    return {
      coverUrl,
      anilistId: cached.anilistId,
    };
  }
  if (typeof cached === "string" && cached) {
    const coverUrl = usableCover(cached) ?? catalogCover;
    return coverUrl ? { coverUrl, anilistId: null } : null;
  }
  return null;
}

async function lookupTitle(title: string, catalogCover: string | null): Promise<CoverHit> {
  try {
    const needle = foldTitle(title);
    const pick = (works: Awaited<ReturnType<typeof searchWorks>>) =>
      works
        .filter((work) => foldTitle(work.title) === needle || foldTitle(work.romaji) === needle)
        .sort((a, b) => mangaFormatRank(b.format) - mangaFormatRank(a.format) || (b.popularity ?? 0) - (a.popularity ?? 0))[0] ?? null;
    let match = pick(await searchWorks(title));
    if (!match && needle !== title.trim().toLocaleLowerCase("es")) match = pick(await searchWorks(needle));
    const hit = { coverUrl: usableCover(match?.coverUrl), anilistId: match?.id ?? null };
    if (hit.coverUrl || hit.anilistId) await kvSet(coverKey(title), hit, Date.now() + 1000 * 60 * 60 * 24 * 30);
    return { coverUrl: hit.coverUrl ?? catalogCover, anilistId: hit.anilistId };
  } catch {
    return { coverUrl: catalogCover, anilistId: null };
  }
}

async function mapPool<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await work(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

export async function workForTitle(year: number, title: string): Promise<CoverHit> {
  const [hit] = await worksForTitles(year, [title]);
  return hit ?? { coverUrl: null, anilistId: null };
}

export async function coverForTitle(year: number, title: string): Promise<string | null> {
  return (await workForTitle(year, title)).coverUrl;
}

export async function coversForTitles(year: number, titles: string[]): Promise<(string | null)[]> {
  const works = await worksForTitles(year, titles);
  return works.map((work) => work.coverUrl);
}

export async function repairBoardCovers(
  year: number,
  titles: string[],
  coverUrls: string[],
  anilistIds: (number | null)[],
): Promise<{ coverUrls: string[]; anilistIds: (number | null)[] }> {
  const nextUrls = titles.map((title, index) => {
    const stored = usableCover(coverUrls[index]);
    if (stored) return stored;
    return usableCover(catalogMatch(year, title)?.coverUrl) ?? "";
  });
  const nextIds = titles.map((title, index) => {
    if (nextUrls[index] && nextUrls[index] === usableCover(coverUrls[index])) return anilistIds[index] ?? null;
    return anilistIdFromCover(nextUrls[index]) ?? catalogAnilistId(title);
  });
  const missing = titles
    .map((title, index) => ({ title: title.trim(), index }))
    .filter((item) => item.title && !nextUrls[item.index]);
  if (missing.length === 0) return { coverUrls: nextUrls, anilistIds: nextIds };
  const works = await worksForTitles(
    year,
    missing.map((item) => item.title),
  );
  missing.forEach((item, workIndex) => {
    const work = works[workIndex];
    const coverUrl = usableCover(work?.coverUrl);
    if (!coverUrl) return;
    nextUrls[item.index] = coverUrl;
    nextIds[item.index] = work?.anilistId ?? anilistIdFromCover(coverUrl);
  });
  return { coverUrls: nextUrls, anilistIds: nextIds };
}

export async function worksForTitles(year: number, titles: string[]): Promise<CoverHit[]> {
  const unique = [...new Set(titles.map((title) => title.trim()).filter(Boolean))];
  const found = new Map<string, CoverHit>();
  const missing: string[] = [];
  const cached = await kvGetMany<CoverHit | string>(unique.map(coverKey));

  for (const title of unique) {
    const catalog = catalogMatch(year, title);
    const catalogId = anilistIdFromCover(catalog?.coverUrl);
    const hit = cachedHit(cached.get(coverKey(title)), catalog?.coverUrl ?? null);
    const catalogCoverUrl = usableCover(catalog?.coverUrl);
    if (catalogCoverUrl) {
      found.set(title.toLocaleLowerCase("es"), {
        coverUrl: catalogCoverUrl,
        anilistId: catalogId ?? hit?.anilistId ?? null,
      });
    } else if (hit) found.set(title.toLocaleLowerCase("es"), hit);
    else missing.push(title);
  }

  const lookedUp = await mapPool(missing, LOOKUP_CONCURRENCY, async (title) => {
    const catalog = catalogMatch(year, title);
    return [title, await lookupTitle(title, catalog?.coverUrl ?? null)] as const;
  });
  for (const [title, hit] of lookedUp) found.set(title.toLocaleLowerCase("es"), hit);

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

export function catalogCover(year: number, title: string): string | null {
  return catalogMatch(year, title)?.coverUrl ?? null;
}

export async function cachedAnilistId(title: string): Promise<number | null> {
  const cached = await kvGetMany<CoverHit | string>([coverKey(title)]);
  const hit = cachedHit(cached.get(coverKey(title)), null);
  return hit?.anilistId ?? null;
}

const DETAIL_TTL = 1000 * 60 * 60 * 24 * 7;

export async function cachedMangaDetail<T>(id: number): Promise<T | null> {
  return kvGet<T>(`anilist-detail-v3:${id}`);
}

export async function staleMangaDetail<T>(id: number): Promise<T | null> {
  return kvGetStale<T>(`anilist-detail-v3:${id}`);
}

export async function storeMangaDetail(id: number, detail: unknown): Promise<void> {
  await kvSet(`anilist-detail-v3:${id}`, detail, Date.now() + DETAIL_TTL);
}
