import { NextResponse, type NextRequest } from "next/server";

import { shouldRedirectToSuccessor, SUNSET_URL } from "@/lib/sunset";

const SUCCESSOR_HOSTS = new Set(["bingobcn.eu", "www.bingobcn.eu"]);

export function middleware(request: NextRequest) {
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
