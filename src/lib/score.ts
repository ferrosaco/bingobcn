import { LICENSES, type LicenseAnswer } from "@/data/answers";
import { RULES_2026, type BingoRules } from "@/data/event-years";
import { CELL_COUNT } from "@/lib/board";

export type CellVerdict = {
  hit: boolean;
  editorialHit: boolean;
  points: number;
};

function lines(): number[][] {
  const rows = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, column) => row * 5 + column),
  );
  const columns = Array.from({ length: 5 }, (_, column) =>
    Array.from({ length: 5 }, (_, row) => row * 5 + column),
  );
  return [...rows, ...columns, [0, 6, 12, 18, 24], [4, 8, 12, 16, 20]];
}

function sameText(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase("es") === right.trim().toLocaleLowerCase("es");
}

export function matchLicense(
  title: string,
  licenses: LicenseAnswer[] = LICENSES,
): LicenseAnswer | undefined {
  const trimmed = title.trim();
  if (!trimmed) return undefined;
  return licenses.find((license) => sameText(license.title, trimmed));
}

function basePoints(index: number, editorialHit: boolean, rules: BingoRules): number {
  if (index === rules.starCell) return rules.starPoints;
  if (editorialHit) return rules.redPoints;
  if (rules.heartCells.includes(index)) return rules.heartPoints;
  return rules.normalPoints;
}

export function scoreBoard(
  titles: string[],
  editorials: string[],
  licenses: LicenseAnswer[] = LICENSES,
  rules: BingoRules = RULES_2026,
): {
  total: number;
  cells: CellVerdict[];
} {
  const redCells = new Set(rules.redCells);
  const cells: CellVerdict[] = Array.from({ length: CELL_COUNT }, (_, index) => {
    const license = matchLicense(titles[index] ?? "", licenses);
    const editorialHit = Boolean(
      license?.editorial &&
        redCells.has(index) &&
        sameText(editorials[index] ?? "", license.editorial),
    );
    const hit = Boolean(license);
    return {
      hit,
      editorialHit,
      points: hit ? basePoints(index, editorialHit, rules) : 0,
    };
  });

  const multiplier = Array.from({ length: CELL_COUNT }, () => 1);
  for (const line of lines()) {
    if (!line.every((index) => cells[index].hit)) continue;
    for (const index of line) multiplier[index] *= rules.lineMultiplier;
  }

  const total = cells.reduce((sum, cell, index) => sum + cell.points * multiplier[index], 0);
  return { total, cells };
}
