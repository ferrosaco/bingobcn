import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { listBoards, listFollowing } from "@/lib/server/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year") || "2026");
  const scope = url.searchParams.get("scope") === "friends" ? "friends" : "all";
  const user = await currentUser();
  if (scope === "friends" && !user) {
    return NextResponse.json({ error: "Entra para ver los bingos de tus amigos." }, { status: 401 });
  }
  const boards = await listBoards({
    year,
    followerId: scope === "friends" ? user?.id : undefined,
  });
  const following = user ? await listFollowing(user.id) : [];
  return NextResponse.json({ boards, following });
}
