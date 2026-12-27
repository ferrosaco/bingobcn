import { NextResponse } from "next/server";

import { isLang } from "@/i18n/translate";
import { currentUser } from "@/lib/server/session";
import { accountsReady, setUserLanguage } from "@/lib/server/store";

function crossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return Boolean(site && site !== "same-origin" && site !== "none");
}

export async function POST(request: Request) {
  if (crossSite(request)) return NextResponse.json({ error: "Petición no válida." }, { status: 403 });
  if (!accountsReady()) {
    return NextResponse.json({ error: "Las cuentas todavía no están abiertas en este servidor." }, { status: 503 });
  }
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entra para guardar el idioma." }, { status: 401 });
  const body = (await request.json()) as { language?: string };
  if (!isLang(body.language)) return NextResponse.json({ error: "Idioma no válido." }, { status: 400 });
  const language = await setUserLanguage(user.id, body.language);
  return NextResponse.json({ language });
}
