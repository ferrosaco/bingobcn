import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { accountsReady } from "@/lib/server/store";
import { vapidPublicKey } from "@/lib/server/push";

export async function GET() {
  const user = await currentUser();
  return NextResponse.json({
    ready: accountsReady(),
    user,
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    bluesky: true,
    push: Boolean(vapidPublicKey()),
    vapidPublicKey: vapidPublicKey(),
  });
}
