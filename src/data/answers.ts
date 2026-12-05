/**
 * Licencias ya anunciadas. El título tiene que coincidir con el texto de la casilla,
 * sin importar mayúsculas ni espacios al principio o al final. La editorial, si se
 * indica, igual: mismas letras, sin distinguir mayúsculas.
 *
 * Ejemplo:
 * { title: "Frieren: Beyond Journey's End", editorial: "Norma Editorial" }
 */
export type LicenseAnswer = {
  title: string;
  editorial?: string;
  /** Portada de AniList. Solo se usa para mostrar el acierto, no para puntuar. */
  coverUrl?: string;
};

export const LICENSES: LicenseAnswer[] = [
  {
    title: "Gusha no Hoshi",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx113649-S4ibREe5eLJi.jpg",
  },
  {
    title: "Shinsoku no Cyborg 009",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx205901-qEc9ffNT87Hk.jpg",
  },
  {
    title: "Ryle to Louis",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/nx100892-XgOod5qiEiM1.jpg",
  },
  {
    title: "Boku to Mimosa no 75-nichi",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx160506-QjTbsE0URvD8.png",
  },
  {
    title: "The Mercenary and the Novelist",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx139122-QtBOjWZpsFJ3.jpg",
  },
  {
    title: "Nijiiro Game Maker",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx138964-twG5kBWY93Qu.png",
  },
  {
    title: "Desperate Zombie",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/n106535-xWZ9pwzYUJyw.png",
  },
  {
    title: "Imperfect Girl",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx87015-nrGlPo2tdOKZ.png",
  },
  {
    title: "Black Sheep: Choujou Kimitsu Bunsekibu",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx187580-z76OMERdLa2q.jpg",
  },
  {
    title: "King in Limbo",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx113424-A7uKg7sDYNes.jpg",
  },
  {
    title: "Brothers of Japan",
    editorial: "Moztros",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/17139.jpg",
  },
];

/**
 * Licencia cero. El nombre exacto de una editorial, como en la lista de
 * editoriales. Su tarjeta sale en Aciertos con el aviso de que no ha anunciado
 * novedades, sin portadas. No puntúa. Si esa editorial tiene títulos en
 * LICENSES, se muestran las portadas y este aviso no.
 */
export const ZERO_LICENSES: string[] = ["Ediciones Tomodomo", "Ivrea"];

export const NO_NEWS = "Esta editorial no ha anunciado novedades.";

export type PublisherHits = {
  editorial: string;
  items: LicenseAnswer[];
  quiet: boolean;
};

export function licensesByPublisher(): PublisherHits[] {
  const groups = new Map<string, LicenseAnswer[]>();
  for (const license of LICENSES) {
    const editorial = license.editorial?.trim() ?? "";
    const title = license.title.trim();
    if (!editorial || !title) continue;
    const list = groups.get(editorial) ?? [];
    list.push(license);
    groups.set(editorial, list);
  }
  for (const name of ZERO_LICENSES) {
    const editorial = name.trim();
    if (!editorial || groups.has(editorial)) continue;
    groups.set(editorial, []);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "es"))
    .map(([editorial, items]) => ({
      editorial,
      items: [...items].sort((a, b) => a.title.localeCompare(b.title, "es")),
      quiet: items.length === 0,
    }));
}
