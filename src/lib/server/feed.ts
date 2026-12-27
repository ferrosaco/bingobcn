import { announcedAtFor, editionFor, isEventYear, LATEST_EVENT_YEAR } from "@/data/event-years";
import { licensesByPublisher } from "@/data/answers";
import { publisherLogo } from "@/data/publishers";
import { catalogWish, repairBoardCovers } from "@/lib/server/covers";
import { listFeed, listHitEvents, titleBoardCounts } from "@/lib/server/store";

const FEED_TTL_MS = 25_000;
const COUNTS_TTL_MS = 25_000;

export const FEED_PAGE_SIZE = 20;

type FeedEntry = Record<string, unknown> & { updatedAt: string };

let publicFeedCache: { at: number; items: FeedEntry[] } | null = null;
let countsCache: { year: number; at: number; counts: Map<string, number> } | null = null;

function licenseFor(year: number, title: string) {
  if (!isEventYear(year)) return null;
  return (
    editionFor(year).licenses.find(
      (item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"),
    ) ?? null
  );
}

async function cachedTitleBoardCounts(year: number) {
  if (countsCache && countsCache.year === year && Date.now() - countsCache.at < COUNTS_TTL_MS) {
    return countsCache.counts;
  }
  const counts = await titleBoardCounts(year);
  countsCache = { year, at: Date.now(), counts };
  return counts;
}

async function buildFeed(followerId?: string): Promise<FeedEntry[]> {
  const items = (await listFeed({ followerId })).filter((item) => item.year === LATEST_EVENT_YEAR);
  const announcements = [];
  const year = LATEST_EVENT_YEAR;
  const edition = editionFor(year);
  const counts = await cachedTitleBoardCounts(year);
  for (const group of licensesByPublisher(edition.licenses, [])) {
    if (group.items.length === 0) continue;
    announcements.push({
      feedKind: "announce" as const,
      id: `announce:${year}:${group.editorial}`,
      year,
      editorial: group.editorial,
      logoUrl: publisherLogo(group.editorial),
      updatedAt: announcedAtFor(year, group.editorial),
      wishes: group.items.map((item) => ({
        title: item.title,
        editorial: group.editorial,
        coverUrl: item.coverUrl ?? null,
        anilistId: null,
        boardCount: counts.get(item.title.trim().toLocaleLowerCase("es")) ?? 0,
      })),
    });
  }

  const friendHits = [];
  if (followerId) {
    const hits = await listHitEvents({ followerId });
    const groups = new Map<string, typeof hits>();
    for (const hit of hits) {
      if (hit.year !== LATEST_EVENT_YEAR) continue;
      const license = licenseFor(hit.year, hit.title);
      const editorial = license?.editorial?.trim() || "";
      if (!editorial) continue;
      const key = `${hit.userId}:${hit.year}:${editorial}`;
      const list = groups.get(key) ?? [];
      list.push(hit);
      groups.set(key, list);
    }
    for (const group of groups.values()) {
      const first = group[0];
      const license = licenseFor(first.year, first.title);
      const editorial = license?.editorial?.trim() || "";
      const updatedAt = group.map((hit) => hit.createdAt).sort().at(-1) ?? first.createdAt;
      friendHits.push({
        feedKind: "friend-hit" as const,
        id: `friend-hit:${first.userId}:${first.year}:${editorial}`,
        userId: first.userId,
        username: first.username,
        year: first.year,
        editorial,
        updatedAt,
        wishes: group.map((hit) => {
          const match = licenseFor(hit.year, hit.title);
          return {
            title: hit.title,
            editorial,
            coverUrl: match?.coverUrl ?? null,
            anilistId: null,
          };
        }),
      });
    }
  }

  const withCatalog = await Promise.all(
    items.map(async (item) => {
      if (item.feedKind === "board") {
        const repaired = await repairBoardCovers(item.year, item.titles, item.coverUrls, item.anilistIds);
        return {
          feedKind: "board" as const,
          id: item.id,
          userId: item.userId,
          username: item.username,
          year: item.year,
          titles: item.titles,
          editorials: item.editorials,
          covers: item.titles.map((_, index) => repaired.coverUrls[index] || null),
          anilistIds: item.titles.map((_, index) => repaired.anilistIds[index] ?? null),
          updatedAt: item.updatedAt,
          likeCount: item.likeCount,
          liked: false,
        };
      }
      const source =
        item.items.length > 0
          ? item.items
          : item.title
            ? [{ title: item.title, editorial: "" }]
            : [];
      return {
        feedKind: "wishlist" as const,
        id: item.id,
        userId: item.userId,
        username: item.username,
        year: item.year,
        kind: item.kind,
        title: item.title,
        wishes: source
          .map((entry) => {
            const catalog = catalogWish(item.year, entry.title, entry.editorial);
            return {
              title: catalog.title,
              editorial: catalog.editorial,
              coverUrl: catalog.coverUrl,
              anilistId: null,
            };
          })
          .sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" })),
        updatedAt: item.updatedAt,
        likeCount: item.likeCount,
        liked: false,
      };
    }),
  );

  return [...withCatalog, ...announcements, ...friendHits].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function publicFeedItems(): Promise<FeedEntry[]> {
  if (publicFeedCache && Date.now() - publicFeedCache.at < FEED_TTL_MS) return publicFeedCache.items;
  const items = await buildFeed();
  publicFeedCache = { at: Date.now(), items };
  return items;
}

export async function friendsFeedItems(followerId: string): Promise<FeedEntry[]> {
  return buildFeed(followerId);
}

export function pageFeed(items: FeedEntry[], offset: number, limit: number) {
  const start = Math.max(0, offset);
  const size = Math.min(Math.max(limit, 1), 40);
  const slice = items.slice(start, start + size);
  const nextOffset = start + slice.length < items.length ? start + slice.length : null;
  return { items: slice, nextOffset };
}

export function readFeedPage(url: URL) {
  const offset = Number(url.searchParams.get("offset") ?? "0");
  const limit = Number(url.searchParams.get("limit") ?? String(FEED_PAGE_SIZE));
  return {
    offset: Number.isFinite(offset) ? offset : 0,
    limit: Number.isFinite(limit) ? limit : FEED_PAGE_SIZE,
  };
}
