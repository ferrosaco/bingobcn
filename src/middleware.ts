import { NextResponse, type NextRequest } from "next/server";

import { shouldRedirectToSuccessor, SUNSET_URL } from "@/lib/sunset";

const SUCCESSOR_HOSTS = new Set(["bingobcn.eu", "www.bingobcn.eu"]);

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function middleware(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (!SAFE_METHODS.has(request.method) && site && site !== "same-origin" && site !== "none") {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (host && SUCCESSOR_HOSTS.has(host)) {
    return NextResponse.next();
  }
  if (shouldRedirectToSuccessor()) {
    return NextResponse.redirect(SUNSET_URL, 307);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
