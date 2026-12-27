import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { listViewerLikes } from "@/lib/server/store";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ likes: [] });
  const likes = await listViewerLikes(user.id);
  return NextResponse.json(
    { likes },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
