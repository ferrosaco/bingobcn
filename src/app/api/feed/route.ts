import { NextResponse } from "next/server";

import { announcedAtFor, editionFor, isEventYear, LATEST_EVENT_YEAR } from "@/data/event-years";
import { licensesByPublisher } from "@/data/answers";
import { publisherLogo } from "@/data/publishers";
import { catalogWish, repairBoardCovers } from "@/lib/server/covers";
import { currentUser } from "@/lib/server/session";
import { listFeed, listFollowing, listHitEvents, titleBoardCounts } from "@/lib/server/store";

function licenseFor(year: number, title: string) {
  if (!isEventYear(year)) return null;
  return (
    editionFor(year).licenses.find(
      (item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"),
    ) ?? null
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") === "friends" ? "friends" : "all";
  const user = await currentUser();
  if (scope === "friends" && !user) {
    return NextResponse.json({ error: "Entra para ver los bingos de tus amigos." }, { status: 401 });
  }
  const items = (
    await listFeed({
      followerId: scope === "friends" ? user?.id : undefined,
      viewerId: user?.id,
    })
  ).filter((item) => item.year === LATEST_EVENT_YEAR);
  const following = user ? await listFollowing(user.id) : [];

  const announcements = [];
  const year = LATEST_EVENT_YEAR;
  const edition = editionFor(year);
  const counts = await titleBoardCounts(year);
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
  if (scope === "friends" && user) {
    const hits = await listHitEvents({ followerId: user.id });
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

  const withCatalog = await Promise.all(items.map(async (item) => {
    if (item.feedKind === "board") {
      const repaired = await repairBoardCovers(item.year, item.titles, item.coverUrls, item.anilistIds);
      return {
        ...item,
        covers: item.titles.map((_, index) => repaired.coverUrls[index] || null),
        anilistIds: item.titles.map((_, index) => repaired.anilistIds[index] ?? null),
      };
    }
    const source =
      item.items.length > 0
        ? item.items
        : item.title
          ? [{ title: item.title, editorial: "" }]
          : [];
    return {
      ...item,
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
    };
  }));

  const merged = [...withCatalog, ...announcements, ...friendHits].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return NextResponse.json({ items: merged, following });
}
