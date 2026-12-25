import { NextResponse } from "next/server";

import { catalogWish, workForTitle, worksForTitles } from "@/lib/server/covers";
import { currentUser } from "@/lib/server/session";
import { listFeed, listFollowing } from "@/lib/server/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") === "friends" ? "friends" : "all";
  const user = await currentUser();
  if (scope === "friends" && !user) {
    return NextResponse.json({ error: "Entra para ver los bingos de tus amigos." }, { status: 401 });
  }
  const items = await listFeed({
    followerId: scope === "friends" ? user?.id : undefined,
    viewerId: user?.id,
  });
  const following = user ? await listFollowing(user.id) : [];
  const withCovers = await Promise.all(
    items.map(async (item) => {
      if (item.feedKind === "hit") return item;
      if (item.feedKind === "board") {
        const works = await worksForTitles(item.year, item.titles);
        return {
          ...item,
          covers: works.map((work) => work.coverUrl),
          anilistIds: works.map((work) => work.anilistId),
        };
      }
      const source =
        item.items.length > 0
          ? item.items
          : item.title
            ? [{ title: item.title, editorial: "" }]
            : [];
      const wishes = await Promise.all(
        source.map(async (entry) => {
          const catalog = catalogWish(item.year, entry.title, entry.editorial);
          const work = await workForTitle(item.year, entry.title);
          return {
            title: catalog.title,
            editorial: catalog.editorial,
            coverUrl: catalog.coverUrl ?? work.coverUrl ?? null,
            anilistId: work.anilistId,
          };
        }),
      );
      return { ...item, wishes };
    }),
  );
  return NextResponse.json({ items: withCovers, following });
}
