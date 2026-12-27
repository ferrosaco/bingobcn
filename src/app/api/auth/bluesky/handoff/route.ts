import { NextResponse } from "next/server";

import { handoffFromRequest, readBlueskyHandoff } from "@/lib/server/bluesky-handoff";

export async function GET(request: Request) {
  const id = handoffFromRequest(request);
  if (!id) return NextResponse.json({ ready: false, error: false, pending: false });
  const saved = await readBlueskyHandoff(id);
  if (!saved) return NextResponse.json({ ready: false, error: true, pending: false });
  return NextResponse.json({
    ready: saved.status === "ready",
    error: saved.status === "error",
    pending: saved.status === "pending",
  });
}
