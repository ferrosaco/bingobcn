/** Nombres exactos. Un texto guardado solo se considera esta editorial si coincide letra por letra. */
export const PUBLISHERS = [
  "Arechi Manga",
  "Devir Manga",
  "Distrito Manga",
  "Ediciones Babylon",
  "Ediciones Tomodomo",
  "Fandogamia",
  "Ivrea",
  "Kibook Ediciones",
  "Mangaline Ediciones",
  "Milky Way Ediciones",
  "Moztros",
  "Norma Editorial",
  "Ooso Còmic",
  "Panini Manga",
  "Pika Ediciones",
  "Planeta Cómic",
  "Satori Ediciones",
  "Sekai Editorial",
] as const;

export type Publisher = (typeof PUBLISHERS)[number];

export const OTHER_EDITORIAL = "__otra__";

export function isPublisher(value: string): value is Publisher {
  return (PUBLISHERS as readonly string[]).includes(value);
}

export function publisherLogo(value: string): string | null {
  if (!isPublisher(value)) return null;
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `/publishers/${slug}.png`;
}

/** Color de fondo de la editorial, el que aguanta el logo en blanco. */
const PUBLISHER_COLORS: Record<Publisher, string> = {
  "Arechi Manga": "#0c1733",
  "Devir Manga": "#004b93",
  "Distrito Manga": "#000000",
  "Ediciones Babylon": "#f0df00",
  "Ediciones Tomodomo": "#2b5672",
  Fandogamia: "#f07020",
  Ivrea: "#4080b0",
  "Kibook Ediciones": "#1c1c1c",
  "Mangaline Ediciones": "#e24141",
  "Milky Way Ediciones": "#ff3d8c",
  Moztros: "#136380",
  "Norma Editorial": "#f8f400",
  "Ooso Còmic": "#008b8c",
  "Panini Manga": "#d8000c",
  "Pika Ediciones": "#00afce",
  "Planeta Cómic": "#0f81e4",
  "Satori Ediciones": "#9e1b32",
  "Sekai Editorial": "#a02020",
};

export function publisherColor(value: string): string {
  if (isPublisher(value)) return PUBLISHER_COLORS[value];
  return "#3e6278";
}

/** El archivo del logo es blanco. En Norma y Babylon se pinta de negro porque el fondo es claro. */
export function publisherLogoInk(value: string): "black" | "white" {
  if (value === "Norma Editorial" || value === "Ediciones Babylon") return "black";
  return "white";
}
