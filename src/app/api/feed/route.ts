import { NextResponse } from "next/server";

import { coversForTitles } from "@/lib/server/covers";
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
      if (item.feedKind !== "board") return item;
      return { ...item, covers: await coversForTitles(item.year, item.titles) };
    }),
  );
  return NextResponse.json({ items: withCovers, following });
}
