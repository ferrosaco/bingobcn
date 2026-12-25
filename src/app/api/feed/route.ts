import { NextResponse } from "next/server";

import { catalogWish } from "@/lib/server/covers";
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
  const withCatalog = items.map((item) => {
    if (item.feedKind === "hit") return item;
    if (item.feedKind === "board") {
      return {
        ...item,
        covers: item.titles.map((title) => catalogWish(item.year, title, "").coverUrl),
        anilistIds: item.titles.map(() => null),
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
      wishes: source.map((entry) => {
        const catalog = catalogWish(item.year, entry.title, entry.editorial);
        return {
          title: catalog.title,
          editorial: catalog.editorial,
          coverUrl: catalog.coverUrl,
          anilistId: null,
        };
      }),
    };
  });
  return NextResponse.json({ items: withCatalog, following });
}
