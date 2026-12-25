import { NextResponse } from "next/server";

import { editionFor, isEventYear } from "@/data/event-years";
import { publisherLogo } from "@/data/publishers";
import { coverForTitle } from "@/lib/server/covers";
import { licenseTops, publicWishlistPublishers } from "@/lib/server/store";

function licenseMeta(year: number, title: string) {
  if (!isEventYear(year)) return { hit: false, editorial: null as string | null, logoUrl: null as string | null };
  const match = editionFor(year).licenses.find(
    (item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"),
  );
  const editorial = match?.editorial?.trim() || null;
  return {
    hit: Boolean(match),
    editorial,
    logoUrl: editorial ? publisherLogo(editorial) : null,
  };
}

export async function GET(request: Request) {
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const tops = await licenseTops(year);
  const withCover = async (item: { title: string; count: number }) => ({
    ...item,
    coverUrl: await coverForTitle(year, item.title),
    ...licenseMeta(year, item.title),
  });
  const publishers = await publicWishlistPublishers(year);
  return NextResponse.json({
    requested: await Promise.all(tops.requested.map(withCover)),
    hits: await Promise.all(tops.hits.map(withCover)),
    lists: await Promise.all(tops.lists.map(withCover)),
    publishers: publishers.map((item) => ({
      ...item,
      logoUrl: publisherLogo(item.editorial),
    })),
  });
}
