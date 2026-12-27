import { NextResponse } from "next/server";

import { readBlueskyHandoff } from "@/lib/server/bluesky-handoff";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const saved = await readBlueskyHandoff(id);
  if (!saved) return NextResponse.json({ ready: false, error: true });
  return NextResponse.json({ ready: saved.status === "ready", error: saved.status === "error" });
}
