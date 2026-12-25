import { NextResponse } from "next/server";

import { currentUser } from "@/lib/server/session";
import { listNotifications } from "@/lib/server/store";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para ver tus notificaciones." }, { status: 401 });
  const items = await listNotifications(user.id);
  return NextResponse.json({ items });
}
