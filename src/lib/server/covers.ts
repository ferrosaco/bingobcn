import { editionFor, isEventYear } from "@/data/event-years";
import { searchManga } from "@/lib/anilist";
import { kvGet, kvSet } from "@/lib/server/store";

function catalogCover(year: number, title: string): string | null {
  if (!isEventYear(year)) return null;
  const match = editionFor(year).licenses.find(
    (item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"),
  );
  return match?.coverUrl ?? null;
}

export async function coverForTitle(year: number, title: string): Promise<string | null> {
  const clean = title.trim();
  if (!clean) return null;
  const catalog = catalogCover(year, clean);
  if (catalog) return catalog;
  const key = `anilist-cover:${clean.toLocaleLowerCase("es")}`;
  const cached = await kvGet<string>(key);
  if (cached) return cached;
  try {
    const works = await searchManga(clean);
    const needle = clean.toLocaleLowerCase("es");
    const match =
      works.find(
        (work) =>
          work.title.trim().toLocaleLowerCase("es") === needle ||
          work.romaji.trim().toLocaleLowerCase("es") === needle,
      ) ?? works[0];
    const url = match?.coverUrl ?? null;
    if (url) await kvSet(key, url, Date.now() + 1000 * 60 * 60 * 24 * 30);
    return url;
  } catch {
    return null;
  }
}

export async function coversForTitles(year: number, titles: string[]): Promise<(string | null)[]> {
  const unique = [...new Set(titles.map((title) => title.trim()).filter(Boolean))];
  const found = new Map<string, string | null>();
  for (const title of unique) {
    found.set(title.toLocaleLowerCase("es"), await coverForTitle(year, title));
  }
  return titles.map((title) => found.get(title.trim().toLocaleLowerCase("es")) ?? null);
}
