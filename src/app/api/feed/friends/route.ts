import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { listFollowers, listFollowing } from "@/lib/server/store";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para ver a tus amigos." }, { status: 401 });
  const [following, followers] = await Promise.all([listFollowing(user.id), listFollowers(user.id)]);
  return NextResponse.json({ following, followers });
}
