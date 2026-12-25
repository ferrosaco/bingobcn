import { NextResponse } from "next/server";

import { editionFor, isEventYear } from "@/data/event-years";
import { licenseTops } from "@/lib/server/store";

export async function GET(request: Request) {
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!isEventYear(year)) return NextResponse.json({ error: "Ese año no está abierto." }, { status: 400 });
  const tops = await licenseTops(year);
  const licenses = editionFor(year).licenses;
  const coverFor = (title: string) =>
    licenses.find((item) => item.title.trim().toLocaleLowerCase("es") === title.trim().toLocaleLowerCase("es"))
      ?.coverUrl ?? null;
  return NextResponse.json({
    requested: tops.requested.map((item) => ({ ...item, coverUrl: coverFor(item.title) })),
    hits: tops.hits.map((item) => ({ ...item, coverUrl: coverFor(item.title) })),
  });
}
