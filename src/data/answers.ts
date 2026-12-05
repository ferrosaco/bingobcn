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
    title: "Witch Hat Atelier",
    editorial: "Milky Way Ediciones",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx98263-kIeaTXrAbGkj.jpg",
  },
  {
    title: "Cross Game",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx31183-XPsJ8LkOF3mD.jpg",
  },
  {
    title: "Shi ni Modori Koujo wa Kurikaesu Sekai wo Owarasetai",
    editorial: "Distrito Manga",
    coverUrl:
      "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx200671-AcPhO7MZk1FB.jpg",
  },
];

export function licensesByPublisher(): { editorial: string; items: LicenseAnswer[] }[] {
  const groups = new Map<string, LicenseAnswer[]>();
  for (const license of LICENSES) {
    const editorial = license.editorial?.trim() ?? "";
    const title = license.title.trim();
    if (!editorial || !title) continue;
    const list = groups.get(editorial) ?? [];
    list.push(license);
    groups.set(editorial, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "es"))
    .map(([editorial, items]) => ({
      editorial,
      items: [...items].sort((a, b) => a.title.localeCompare(b.title, "es")),
    }));
}
