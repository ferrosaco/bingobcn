/**
 * Licencias anunciadas en Manga Barcelona, años cerrados.
 * El orden de `counts` es 2022, 2023, 2024, 2025.
 * 2026 no vive aquí: sale de las licencias cargadas en la web.
 */
export const PAST_YEARS = [2022, 2023, 2024, 2025] as const;

export type PastYear = (typeof PAST_YEARS)[number];

export type LicenseHistoryRow = {
  editorial: string;
  counts: [number, number, number, number];
};

export const LICENSE_HISTORY: LicenseHistoryRow[] = [
  { editorial: "Pika Ediciones", counts: [0, 0, 2, 4] },
  { editorial: "Panini Manga", counts: [4, 3, 2, 4] },
  { editorial: "Distrito Manga", counts: [10, 8, 5, 10] },
  { editorial: "Kibook Ediciones", counts: [0, 1, 1, 1] },
  { editorial: "Ivrea", counts: [5, 0, 0, 15] },
  { editorial: "Planeta Cómic", counts: [56, 42, 47, 55] },
  { editorial: "Diábolo Ediciones", counts: [0, 0, 0, 1] },
  { editorial: "Fandogamia", counts: [3, 2, 0, 4] },
  { editorial: "Ediciones Babylon", counts: [4, 4, 0, 4] },
  { editorial: "Sekai Editorial", counts: [6, 2, 3, 4] },
  { editorial: "Norma Editorial", counts: [18, 21, 27, 25] },
  { editorial: "Milky Way Ediciones", counts: [17, 13, 17, 15] },
  { editorial: "Arechi Manga", counts: [23, 16, 22, 7] },
  { editorial: "Devir Manga", counts: [0, 0, 0, 6] },
  { editorial: "Monogatari Novels", counts: [0, 5, 7, 0] },
  { editorial: "Ediciones Tomodomo", counts: [3, 5, 2, 0] },
  { editorial: "Moztros", counts: [0, 0, 8, 0] },
  { editorial: "Fujur", counts: [5, 3, 2, 0] },
  { editorial: "Tsubaki Comics", counts: [0, 4, 4, 0] },
  { editorial: "Ooso Còmic", counts: [1, 1, 0, 1] },
  { editorial: "ECC", counts: [0, 13, 0, 0] },
  { editorial: "Kitsune Manga", counts: [3, 5, 0, 0] },
  { editorial: "Nowevolution Editorial", counts: [2, 0, 0, 0] },
  { editorial: "Satori Ediciones", counts: [4, 0, 0, 0] },
];

export const PREVIOUS_EVENT_YEAR = 2025;

export function licensesInPastYear(year: PastYear): number {
  const index = PAST_YEARS.indexOf(year);
  return LICENSE_HISTORY.reduce((sum, row) => sum + row.counts[index], 0);
}
