export const CELL_COUNT = 25;

/** Centro de cada lado: arriba, izquierda, derecha, abajo. */
export const RED_CELLS = new Set([2, 10, 14, 22]);

/** Corazones (milagritos) en las cuatro esquinas. */
export const HEART_CELLS = new Set([0, 4, 20, 24]);

/** Estrella (licencia estrella), centro del cartón. */
export const STAR_CELL = 12;

export function cellDescription(
  index: number,
  label: (key: "bingo.cell" | "bingo.cellRed" | "bingo.cellHeart" | "bingo.cellStar", vars?: Record<string, string | number>) => string = (key, vars) => {
    if (key === "bingo.cell") return `Fila ${vars?.row}, columna ${vars?.column}`;
    if (key === "bingo.cellRed") return "casilla roja";
    if (key === "bingo.cellHeart") return "milagrito";
    return "licencia estrella";
  },
): string {
  const row = Math.floor(index / 5) + 1;
  const column = (index % 5) + 1;
  const marks = [label("bingo.cell", { row, column })];
  if (RED_CELLS.has(index)) marks.push(label("bingo.cellRed"));
  if (HEART_CELLS.has(index)) marks.push(label("bingo.cellHeart"));
  if (index === STAR_CELL) marks.push(label("bingo.cellStar"));
  return marks.join(", ");
}
