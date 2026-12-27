import { LICENSES, LICENSES_2027, ZERO_LICENSES, type LicenseAnswer } from "@/data/answers";
import { HEART_CELLS, RED_CELLS, STAR_CELL } from "@/lib/board";

export const EVENT_YEARS = [2026, 2027] as const;
export type EventYear = (typeof EVENT_YEARS)[number];
export const LATEST_EVENT_YEAR: EventYear = EVENT_YEARS[EVENT_YEARS.length - 1];
export const DEFAULT_EVENT_YEAR: EventYear = LATEST_EVENT_YEAR;

export type BingoRules = {
  redCells: number[];
  heartCells: number[];
  starCell: number;
  redPoints: number;
  heartPoints: number;
  starPoints: number;
  normalPoints: number;
  lineMultiplier: number;
};

/** Normas de 2026. Las de 2027 se cambian aquí cuando se publiquen. */
export const RULES_2026: BingoRules = {
  redCells: [...RED_CELLS],
  heartCells: [...HEART_CELLS],
  starCell: STAR_CELL,
  redPoints: 3,
  heartPoints: 1,
  starPoints: 3,
  normalPoints: 1,
  lineMultiplier: 2,
};

export type EventEdition = {
  year: EventYear;
  licenses: LicenseAnswer[];
  quietPublishers: string[];
  rules: BingoRules;
  announcedAt: string;
};

export const EDITIONS: Record<EventYear, EventEdition> = {
  2026: {
    year: 2026,
    licenses: LICENSES,
    quietPublishers: ZERO_LICENSES,
    rules: RULES_2026,
    announcedAt: "",
  },
  2027: {
    year: 2027,
    licenses: LICENSES_2027,
    quietPublishers: [],
    rules: RULES_2026,
    announcedAt: "2026-12-25T10:00:00.000Z",
  },
};

/** Tomodomo's 2027 licenses were added after the other provisional announcements. */
export const TOMODOMO_ANNOUNCED_AT = "2026-12-27T11:29:00.000Z";

/** Sekai's two provisional 2027 licenses, announced again to test notification language. */
export const SEKAI_ANNOUNCED_AT = "2026-12-27T20:33:00.000Z";

/** Ivrea's provisional 2027 licenses, added to test a hit notification. */
export const IVREA_ANNOUNCED_AT = "2026-12-27T15:22:00.000Z";

export function isEventYear(value: number): value is EventYear {
  return (EVENT_YEARS as readonly number[]).includes(value);
}

export function editionFor(year: EventYear): EventEdition {
  return EDITIONS[year];
}

export function announcedAtFor(year: EventYear, editorial: string): string {
  if (year === 2027 && editorial === "Ediciones Tomodomo") return TOMODOMO_ANNOUNCED_AT;
  if (year === 2027 && editorial === "Sekai Editorial") return SEKAI_ANNOUNCED_AT;
  if (year === 2027 && editorial === "Ivrea") return IVREA_ANNOUNCED_AT;
  return editionFor(year).announcedAt;
}
