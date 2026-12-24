import { NextResponse } from "next/server";

import { blueskyMetadata } from "@/lib/server/bluesky";

export async function GET(request: Request) {
  return NextResponse.json(blueskyMetadata(new URL(request.url).origin));
}
