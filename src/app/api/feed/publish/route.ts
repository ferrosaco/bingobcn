import { NextResponse } from "next/server";

import { editionFor, isEventYear } from "@/data/event-years";
import { scoreBoard } from "@/lib/score";
import { sendPush } from "@/lib/server/push";
import { currentUser } from "@/lib/server/session";
import { accountsReady, followerIds, publishBoard } from "@/lib/server/store";

export async function POST(request: Request) {
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para publicar tu bingo." }, { status: 401 });
  const body = (await request.json()) as {
    year?: number;
    titles?: string[];
    editorials?: string[];
  };
  const year = Number(body.year);
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const titles = Array.isArray(body.titles) ? body.titles.map((item) => String(item ?? "")) : [];
  const editorials = Array.isArray(body.editorials) ? body.editorials.map((item) => String(item ?? "")) : [];
  const edition = editionFor(year);
  const verdict = scoreBoard(titles, editorials, edition.licenses, edition.rules);
  const hits = titles.filter((title, index) => verdict.cells[index]?.hit && title.trim());
  const { board, newHits } = await publishBoard({
    user,
    year,
    titles,
    editorials,
    score: verdict.total,
    hits,
  });
  if (newHits.length > 0) {
    const followers = await followerIds(user.id);
    await sendPush(followers, {
      title: "Bingo Barcelona",
      body: `${user.displayName} ha acertado ${newHits[0]}${newHits.length > 1 ? ` y ${newHits.length - 1} más` : ""}.`,
    });
  }
  return NextResponse.json({ board });
}
