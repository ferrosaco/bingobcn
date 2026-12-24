import { NextResponse } from "next/server";

import { shouldRedirectToSuccessor, SUNSET_URL } from "@/lib/sunset";

export function middleware() {
  if (shouldRedirectToSuccessor()) {
    return NextResponse.redirect(SUNSET_URL, 307);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
