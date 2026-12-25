import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { searchUsers } from "@/lib/server/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await currentUser();
  const users = await searchUsers(url.searchParams.get("q") ?? "", user?.id);
  return NextResponse.json({ users });
}
