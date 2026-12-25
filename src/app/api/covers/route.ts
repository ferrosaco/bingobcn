import { NextResponse } from "next/server";

import { isEventYear } from "@/data/event-years";
import { worksForTitles } from "@/lib/server/covers";

export async function POST(request: Request) {
  const body = (await request.json()) as { year?: number; titles?: unknown };
  const year = Number(body.year);
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const titles = Array.isArray(body.titles)
    ? body.titles.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : [];
  if (titles.length === 0) return NextResponse.json({ works: [] });
  if (titles.length > 30) return NextResponse.json({ error: "Demasiados títulos." }, { status: 400 });
  const works = await worksForTitles(year, titles);
  return NextResponse.json({
    works: titles.map((title, index) => ({
      title,
      coverUrl: works[index]?.coverUrl ?? null,
      anilistId: works[index]?.anilistId ?? null,
    })),
  });
}
