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

export const LICENSES: LicenseAnswer[] = [];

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
