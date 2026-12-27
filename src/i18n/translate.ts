import { ACCESSIBILITY_KEYS } from "@/i18n/accessibility";
import ca from "@/i18n/ca.json";
import en from "@/i18n/en.json";
import es from "@/i18n/es.json";
import eu from "@/i18n/eu.json";
import gl from "@/i18n/gl.json";
import ja from "@/i18n/ja.json";

export const LANGS = [
  { id: "es", name: "Español", flag: "/flags/es.svg" },
  { id: "ca", name: "Català", flag: "/flags/ca.svg" },
  { id: "gl", name: "Galego", flag: "/flags/gl.svg" },
  { id: "eu", name: "Euskara", flag: "/flags/eu.svg" },
  { id: "en", name: "English", flag: "/flags/en.svg" },
  { id: "ja", name: "日本語", flag: "/flags/ja.svg" },
] as const;

export type Lang = (typeof LANGS)[number]["id"];
export type MessageKey = keyof typeof es;

const CATALOG: Record<Lang, Partial<Record<string, string>>> = {
  es,
  en,
  gl,
  ca,
  eu,
  ja,
};

export const ERROR_KEYS = Object.fromEntries(
  Object.entries(es)
    .filter(([key]) => key.startsWith("error."))
    .map(([key, value]) => [value, key as MessageKey]),
) as Record<string, MessageKey>;

export function isLang(value: string | null | undefined): value is Lang {
  return LANGS.some((item) => item.id === value);
}

export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  const source: Lang =
    ACCESSIBILITY_KEYS.has(key) && (lang === "ca" || lang === "gl" || lang === "eu")
      ? "es"
      : ACCESSIBILITY_KEYS.has(key) && lang === "ja"
        ? "en"
        : lang;
  const table = CATALOG[source];
  const chosen = table[key];
  const template = (chosen && chosen.trim() ? chosen : es[key]) ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}
