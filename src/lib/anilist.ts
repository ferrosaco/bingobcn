const ENDPOINT = "https://graphql.anilist.co";

const MEDIA_FIELDS = `
  id
  format
  startDate { year }
  title { romaji english }
  coverImage { extraLarge }
`;

const DETAIL_FIELDS = `
  id
  idMal
  siteUrl
  title { romaji english native userPreferred }
  format
  status
  description(asHtml: false)
  startDate { year month day }
  endDate { year month day }
  chapters
  volumes
  countryOfOrigin
  source
  isLicensed
  coverImage { extraLarge large color }
  bannerImage
  genres
  synonyms
  averageScore
  meanScore
  popularity
  favourites
  tags { name rank category isMediaSpoiler }
  staff(perPage: 8) { edges { role node { name { full } } } }
  relations { edges { relationType node { id title { romaji english } format type } } }
  externalLinks { site url }
`;

const SEARCH_QUERY = `
  query ($texto: String) {
    Page(perPage: 8) {
      media(search: $texto, type: MANGA, sort: SEARCH_MATCH) { ${MEDIA_FIELDS} popularity }
    }
  }
`;

const BY_ID_QUERY = `
  query ($id: Int) {
    Media(id: $id) { ${MEDIA_FIELDS} }
  }
`;

const DETAIL_QUERY = `
  query ($id: Int) {
    Media(id: $id) { ${DETAIL_FIELDS} }
  }
`;

type Media = {
  id: number;
  format: string | null;
  startDate: { year: number | null } | null;
  title: { romaji: string | null; english: string | null };
  coverImage: { extraLarge: string | null };
  popularity?: number | null;
};

export type AnilistWork = {
  id: number;
  title: string;
  romaji: string;
  coverUrl: string;
  year: number | null;
  format: string | null;
  popularity?: number | null;
};

export type AnilistDetail = {
  id: number;
  idMal: number | null;
  siteUrl: string | null;
  title: string;
  romaji: string;
  english: string;
  native: string;
  format: string | null;
  status: string | null;
  description: string;
  startDate: string | null;
  endDate: string | null;
  chapters: number | null;
  volumes: number | null;
  countryOfOrigin: string | null;
  source: string | null;
  isLicensed: boolean | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  genres: string[];
  synonyms: string[];
  averageScore: number | null;
  meanScore: number | null;
  popularity: number | null;
  favourites: number | null;
  tags: { name: string; rank: number | null }[];
  demographic: string | null;
  staff: { role: string; name: string }[];
  relations: { id: number; relation: string; title: string; format: string | null; type: string | null }[];
  links: { site: string; url: string }[];
};

function toWork(media: Media): AnilistWork | null {
  const coverUrl = media.coverImage.extraLarge;
  if (!coverUrl) return null;
  const romaji = media.title.romaji?.trim() || "Sin título";
  const english = media.title.english?.trim() || "";
  return {
    id: media.id,
    title: english || romaji,
    romaji,
    coverUrl,
    year: media.startDate?.year ?? null,
    format: media.format,
    popularity: media.popularity ?? null,
  };
}

const DEMOGRAPHIC_NAMES: Record<string, string> = {
  Shounen: "Shônen",
  Shoujo: "Shôjo",
  Seinen: "Seinen",
  Josei: "Josei",
  Kids: "Kodomo",
};

function topDemographic(tags: { name: string; rank: number | null; category: string | null }[]): string | null {
  const ranked = tags
    .filter((tag) => tag.category === "Demographic" && tag.name.trim())
    .sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0) || a.name.localeCompare(b.name));
  const top = ranked[0];
  if (!top) return null;
  return DEMOGRAPHIC_NAMES[top.name] ?? top.name;
}

const LOVE_LABELS: Record<string, string> = {
  "Boys' Love": "BL",
  Yuri: "Yuri",
};

function sheetDemographic(
  tags: { name: string; rank: number | null }[],
  demographic: string | null,
): string | null {
  const love = tags
    .filter((tag) => LOVE_LABELS[tag.name] && (tag.rank ?? 0) >= 70)
    .sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0) || a.name.localeCompare(b.name));
  const top = love[0];
  if (!top) return demographic;
  return LOVE_LABELS[top.name] ?? demographic;
}

function plain(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .trim();
}

function dateText(value: { year: number | null; month: number | null; day: number | null } | null): string | null {
  if (!value?.year) return null;
  const month = value.month ? String(value.month).padStart(2, "0") : "";
  const day = value.day ? String(value.day).padStart(2, "0") : "";
  return [value.year, month, day].filter(Boolean).join("-");
}

let anilistQueue = Promise.resolve();
let lastAnilistAt = 0;
let blockedUntil = 0;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function rateLimitError() {
  return new Error("AniList pide un respiro. Espera un minuto y vuelve a probar.");
}

async function askOnce<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  if (Date.now() < blockedUntil) throw rateLimitError();
  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new Error("No hay conexión con AniList.");
  }
  if (response.status === 429) {
    const retryAfter = Number(response.headers.get("retry-after"));
    const pause = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 60) * 1000 : 60_000;
    blockedUntil = Date.now() + pause;
    throw rateLimitError();
  }
  if (!response.ok) {
    throw new Error("AniList no responde ahora mismo.");
  }
  const payload = (await response.json()) as { data?: T; errors?: unknown[] };
  if (!payload.data) throw new Error("AniList no ha devuelto resultados.");
  return payload.data;
}

async function ask<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const run = anilistQueue.then(async () => {
    if (Date.now() < blockedUntil) throw rateLimitError();
    const gap = 700 - (Date.now() - lastAnilistAt);
    if (gap > 0) await wait(gap);
    lastAnilistAt = Date.now();
    return askOnce<T>(query, variables);
  });
  anilistQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function anilistIdFromText(text: string): number | null {
  const match = text.match(/anilist\.co\/(?:manga|anime)\/(\d+)/i);
  if (!match) return null;
  return Number(match[1]);
}

export function anilistIdFromCover(url: string | null | undefined): number | null {
  const match = url?.match(/\/media\/(?:manga|anime)\/cover\/(?:large|medium)\/(?:bx|nx|b)?(\d+)/i);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function isAnimeCoverUrl(url: string | null | undefined): boolean {
  return Boolean(url && /\/media\/anime\//i.test(url));
}

export async function searchManga(text: string): Promise<AnilistWork[]> {
  const data = await ask<{ Page: { media: Media[] } }>(SEARCH_QUERY, { texto: text });
  return data.Page.media.map(toWork).filter((work): work is AnilistWork => work !== null && !isAnimeFormat(work.format));
}

export async function searchWorks(text: string): Promise<AnilistWork[]> {
  const manga = await searchManga(text);
  if (manga.length > 0) return manga;
  const folded = foldTitle(text);
  if (folded === text.trim().toLocaleLowerCase("es")) return [];
  return searchManga(folded);
}

export function isAnimeFormat(format: string | null | undefined): boolean {
  return format === "TV" || format === "TV_SHORT" || format === "MOVIE" || format === "SPECIAL" || format === "OVA" || format === "ONA" || format === "MUSIC";
}

export function mangaFormatRank(format: string | null | undefined): number {
  if (format === "MANGA" || format === "ONE_SHOT") return 2;
  if (format === "NOVEL") return 1;
  return isAnimeFormat(format) ? 0 : 1;
}

export function foldTitle(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ");
}

export async function mangaById(id: number): Promise<AnilistWork | null> {
  const data = await ask<{ Media: Media | null }>(BY_ID_QUERY, { id });
  const work = data.Media ? toWork(data.Media) : null;
  if (!work || !isAnimeFormat(work.format)) return work;
  const matches = await searchManga(work.title || work.romaji);
  const needle = foldTitle(work.title || work.romaji);
  return (
    matches
      .filter((item) => foldTitle(item.title) === needle || foldTitle(item.romaji) === needle)
      .sort((a, b) => mangaFormatRank(b.format) - mangaFormatRank(a.format) || (b.popularity ?? 0) - (a.popularity ?? 0))[0] ??
    matches[0] ??
    null
  );
}

export async function mangaDetail(id: number): Promise<AnilistDetail | null> {
  const data = await ask<{
    Media: {
      id: number;
      idMal: number | null;
      siteUrl: string | null;
      title: { romaji: string | null; english: string | null; native: string | null; userPreferred: string | null };
      format: string | null;
      status: string | null;
      description: string | null;
      startDate: { year: number | null; month: number | null; day: number | null } | null;
      endDate: { year: number | null; month: number | null; day: number | null } | null;
      chapters: number | null;
      volumes: number | null;
      countryOfOrigin: string | null;
      source: string | null;
      isLicensed: boolean | null;
      coverImage: { extraLarge: string | null; large: string | null; color: string | null } | null;
      bannerImage: string | null;
      genres: string[] | null;
      synonyms: string[] | null;
      averageScore: number | null;
      meanScore: number | null;
      popularity: number | null;
      favourites: number | null;
      tags: { name: string; rank: number | null; category: string | null; isMediaSpoiler: boolean | null }[] | null;
      staff: { edges: { role: string | null; node: { name: { full: string | null } | null } | null }[] | null } | null;
      relations: {
        edges: {
          relationType: string | null;
          node: { id: number; type: string | null; title: { romaji: string | null; english: string | null } | null; format: string | null } | null;
        }[] | null;
      } | null;
      externalLinks: { site: string | null; url: string | null }[] | null;
    } | null;
  }>(DETAIL_QUERY, { id });
  const media = data.Media;
  if (!media) return null;
  const romaji = media.title.romaji?.trim() || "";
  const english = media.title.english?.trim() || "";
  return {
    id: media.id,
    idMal: media.idMal,
    siteUrl: media.siteUrl,
    title: media.title.userPreferred?.trim() || english || romaji || "Sin título",
    romaji,
    english,
    native: media.title.native?.trim() || "",
    format: media.format,
    status: media.status,
    description: plain(media.description),
    startDate: dateText(media.startDate),
    endDate: dateText(media.endDate),
    chapters: media.chapters,
    volumes: media.volumes,
    countryOfOrigin: media.countryOfOrigin,
    source: media.source,
    isLicensed: media.isLicensed,
    coverUrl: media.coverImage?.extraLarge || media.coverImage?.large || null,
    bannerUrl: media.bannerImage,
    genres: media.genres ?? [],
    synonyms: media.synonyms ?? [],
    averageScore: media.averageScore,
    meanScore: media.meanScore,
    popularity: media.popularity,
    favourites: media.favourites,
    tags: (media.tags ?? [])
      .filter((tag) => tag.name && !tag.isMediaSpoiler)
      .map((tag) => ({ name: tag.name, rank: tag.rank })),
    demographic: sheetDemographic(
      (media.tags ?? []).filter((tag) => tag.name && !tag.isMediaSpoiler),
      topDemographic(media.tags ?? []),
    ),
    staff: (media.staff?.edges ?? [])
      .map((edge) => ({ role: edge.role?.trim() || "", name: edge.node?.name?.full?.trim() || "" }))
      .filter((edge) => edge.name),
    relations: (media.relations?.edges ?? [])
      .map((edge) => ({
        id: edge.node?.id ?? 0,
        relation: edge.relationType?.trim() || "",
        title: edge.node?.title?.english?.trim() || edge.node?.title?.romaji?.trim() || "",
        format: edge.node?.format ?? null,
        type: edge.node?.type ?? null,
      }))
      .filter((edge) => edge.id && edge.title),
    links: (media.externalLinks ?? [])
      .map((link) => ({ site: link.site?.trim() || "", url: link.url?.trim() || "" }))
      .filter((link) => link.url),
  };
}
