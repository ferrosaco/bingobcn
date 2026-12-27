import { NextResponse } from "next/server";

import { friendsFeedItems, pageFeed, publicFeedItems, readFeedPage } from "@/lib/server/feed";
import { currentUser } from "@/lib/server/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") === "friends" ? "friends" : "all";
  const page = readFeedPage(url);

  if (scope === "friends") {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Entra para ver los bingos de tus amigos." }, { status: 401 });
    }
    const items = await friendsFeedItems(user.id);
    return NextResponse.json(pageFeed(items, page.offset, page.limit), {
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const items = await publicFeedItems();
  return NextResponse.json(pageFeed(items, page.offset, page.limit), {
    headers: { "Cache-Control": "public, s-maxage=25, stale-while-revalidate=30" },
  });
}
