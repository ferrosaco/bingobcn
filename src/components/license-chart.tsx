"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { licensesByPublisher } from "@/data/answers";
import { editionFor } from "@/data/event-years";
import { LICENSE_HISTORY } from "@/data/license-history";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";

const YEARS = [2022, 2023, 2024, 2025, 2026, 2027] as const;
const TOTAL_KEY = "Total";
const TOTAL_COLOR = "#ff2438";
const MISSING_COLOR = "#8b97a3";
const DARK_YELLOW = "#a68400";

const VB_W = 520;
const PAD_L = 40;
const PAD_R = 16;
const PAD_T = 14;
const PAD_B = 30;

type Series = {
  editorial: string;
  color: string;
  stroke: string;
  logo: string | null;
  ink: "black" | "white";
  text: boolean;
  total: boolean;
  values: number[];
  from: number;
  to: number;
};

type Hover = {
  editorial: string;
  yearIndex: number;
  leftPct: number;
  topPct: number;
};

/** Primer y último año con licencias. Los ceros de los extremos no se dibujan; los de en medio, sí. */
function drawnSpan(values: number[]): { from: number; to: number } | null {
  let from = -1;
  let to = -1;
  for (let index = 0; index < values.length; index += 1) {
    if (values[index] > 0) {
      if (from < 0) from = index;
      to = index;
    }
  }
  if (from < 0) return null;
  return { from, to };
}

type Plot = {
  height: number;
  max: number;
  ticks: number[];
};

function buildPlot(height: number, peak: number): Plot {
  const step = peak <= 20 ? 5 : peak <= 60 ? 10 : peak <= 120 ? 20 : 30;
  const max = Math.max(step, Math.ceil(Math.max(peak, 1) / step) * step);
  const ticks: number[] = [];
  for (let value = 0; value <= max; value += step) ticks.push(value);
  return { height, max, ticks };
}

function xAt(index: number): number {
  const inner = VB_W - PAD_L - PAD_R;
  return PAD_L + (inner * index) / (YEARS.length - 1);
}

function yAt(value: number, plot: Plot): number {
  const bottom = plot.height - PAD_B;
  return bottom - (value / plot.max) * (bottom - PAD_T);
}

function stackAt(series: Series[], index: number, year: number): { base: number; top: number } {
  let base = 0;
  for (let cursor = 0; cursor < index; cursor += 1) base += series[cursor].values[year];
  return { base, top: base + series[index].values[year] };
}

function stackArea(series: Series[], index: number, plot: Plot): string {
  const upper: string[] = [];
  const lower: string[] = [];
  for (let year = 0; year < YEARS.length; year += 1) {
    const level = stackAt(series, index, year);
    upper.push(`${xAt(year).toFixed(2)} ${yAt(level.top, plot).toFixed(2)}`);
    lower.push(`${xAt(year).toFixed(2)} ${yAt(level.base, plot).toFixed(2)}`);
  }
  return `M${upper.join("L")}L${[...lower].reverse().join("L")}Z`;
}

function stackLine(series: Series[], index: number, plot: Plot): string {
  let path = "";
  for (let year = 0; year < YEARS.length; year += 1) {
    const level = stackAt(series, index, year);
    path += `${year === 0 ? "M" : "L"}${xAt(year).toFixed(2)} ${yAt(level.top, plot).toFixed(2)}`;
  }
  return path;
}

function linePath(series: Series, plot: Plot): string {
  let path = "";
  for (let index = series.from; index <= series.to; index += 1) {
    const command = index === series.from ? "M" : "L";
    path += `${command}${xAt(index).toFixed(2)} ${yAt(series.values[index], plot).toFixed(2)}`;
  }
  return path;
}

function distanceToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / length));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function LicenseChart() {
  const sourcesTitle = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [legend, setLegend] = useState(false);
  const [stackedView, setStackedView] = useState(true);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set([TOTAL_KEY]));
  const [hover, setHover] = useState<Hover | null>(null);
  const [plotHeight, setPlotHeight] = useState(340);

  const model = useMemo(() => {
    const current = new Map(
      licensesByPublisher(editionFor(2026).licenses, editionFor(2026).quietPublishers).map((group) => [
        group.editorial,
        group.items.length,
      ]),
    );
    const next = new Map(
      licensesByPublisher(editionFor(2027).licenses, editionFor(2027).quietPublishers).map((group) => [
        group.editorial,
        group.items.length,
      ]),
    );
    const rows = new Map<string, number[]>();
    for (const row of LICENSE_HISTORY) {
      rows.set(row.editorial, [...row.counts, current.get(row.editorial) ?? 0, next.get(row.editorial) ?? 0]);
    }
    for (const editorial of new Set([...current.keys(), ...next.keys()])) {
      const count = current.get(editorial) ?? 0;
      const upcoming = next.get(editorial) ?? 0;
      if ((count > 0 || upcoming > 0) && !rows.has(editorial)) {
        rows.set(editorial, [0, 0, 0, 0, count, upcoming]);
      }
    }

    const series: Series[] = [];
    for (const [editorial, values] of rows) {
      const span = drawnSpan(values);
      if (!span) continue;
      const logo = publisherLogo(editorial);
      const color = logo ? publisherColor(editorial) : MISSING_COLOR;
      const yellow = editorial === "Norma Editorial" || editorial === "Ediciones Babylon";
      series.push({
        editorial,
        color,
        stroke: yellow ? DARK_YELLOW : color,
        logo,
        ink: publisherLogoInk(editorial),
        text: !logo,
        total: false,
        values,
        from: span.from,
        to: span.to,
      });
    }
    series.sort((a, b) => Math.max(...b.values) - Math.max(...a.values));

    const totals = YEARS.map((_, index) => series.reduce((sum, item) => sum + item.values[index], 0));
    const total: Series = {
      editorial: TOTAL_KEY,
      color: TOTAL_COLOR,
      stroke: TOTAL_COLOR,
      logo: null,
      ink: "white",
      text: true,
      total: true,
      values: totals,
      from: 0,
      to: YEARS.length - 1,
    };
    return { series, total };
  }, []);

  const visible = useMemo(
    () => [model.total, ...model.series].filter((item) => !hidden.has(item.editorial)),
    [hidden, model],
  );
  const options = useMemo(
    () => [...model.series].sort((a, b) => a.editorial.localeCompare(b.editorial, "es")),
    [model],
  );
  const stacked = useMemo(() => {
    const publishers = visible
      .filter((series) => !series.total)
      .sort((a, b) => a.editorial.localeCompare(b.editorial, "es"));
    if (publishers.length === 0 && visible.some((series) => series.total)) return [model.total];
    return publishers;
  }, [model.total, visible]);
  const plot = useMemo(() => {
    if (stackedView) {
      let peak = 0;
      for (let index = 0; index < YEARS.length; index += 1) {
        peak = Math.max(peak, stacked.reduce((sum, series) => sum + series.values[index], 0));
      }
      return buildPlot(plotHeight, peak);
    }
    const peak = visible.reduce((max, item) => Math.max(max, ...item.values), 0);
    return buildPlot(plotHeight, peak);
  }, [plotHeight, stacked, stackedView, visible]);
  const active = hover ? [model.total, ...model.series].find((item) => item.editorial === hover.editorial) : null;

  useEffect(() => {
    const node = plotRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) return;
      setPlotHeight(Math.max(240, VB_W * (rect.height / rect.width)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!filterOpen) return;
    filterRef.current?.querySelector(".license-filter")?.scrollIntoView({ block: "nearest" });
    function onPointer(event: PointerEvent) {
      if (!filterRef.current?.contains(event.target as Node)) setFilterOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [filterOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(event: ReactPointerEvent<SVGSVGElement>): Hover | null {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix || matrix.a === 0) return null;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    const px = local.x;
    const py = local.y;
    if (stackedView) {
      const span = xAt(1) - xAt(0);
      const clamped = Math.max(xAt(0), Math.min(xAt(YEARS.length - 1), px));
      let year = 0;
      while (year < YEARS.length - 2 && clamped > xAt(year + 1)) year += 1;
      const t = Math.max(0, Math.min(1, (clamped - xAt(year)) / span));
      let base0 = 0;
      let base1 = 0;
      for (const series of stacked) {
        const next = Math.min(year + 1, YEARS.length - 1);
        const top0 = base0 + series.values[year];
        const top1 = base1 + series.values[next];
        const yTop = yAt(top0 + (top1 - top0) * t, plot);
        const yBase = yAt(base0 + (base1 - base0) * t, plot);
        base0 = top0;
        base1 = top1;
        if (py > yBase + 3 || py < yTop - 3) continue;
        const yearIndex = t < 0.5 ? year : next;
        const level = stackAt(stacked, stacked.indexOf(series), yearIndex);
        return {
          editorial: series.editorial,
          yearIndex,
          leftPct: (xAt(yearIndex) / VB_W) * 100,
          topPct: (yAt(level.top, plot) / plot.height) * 100,
        };
      }
      return null;
    }
    const threshold = 16 / matrix.a;
    let best: { series: Series; distance: number; point: boolean } | null = null;
    for (const series of visible) {
      let distance = Infinity;
      if (series.from === series.to) {
        distance = Math.hypot(px - xAt(series.from), py - yAt(series.values[series.from], plot));
      } else {
        for (let index = series.from; index < series.to; index += 1) {
          distance = Math.min(
            distance,
            distanceToSegment(
              px,
              py,
              xAt(index),
              yAt(series.values[index], plot),
              xAt(index + 1),
              yAt(series.values[index + 1], plot),
            ),
          );
        }
      }
      const point = series.from === series.to;
      if (!best || distance < best.distance - 0.5) best = { series, distance, point };
      else if (point && !best.point && distance <= best.distance + 8) best = { series, distance, point };
    }
    if (!best || best.distance > threshold) return null;
    const series = best.series;
    let yearIndex = series.from;
    let nearest = Infinity;
    for (let index = series.from; index <= series.to; index += 1) {
      const distance = Math.abs(xAt(index) - px);
      if (distance < nearest) {
        nearest = distance;
        yearIndex = index;
      }
    }
    const leftPct = (xAt(yearIndex) / VB_W) * 100;
    const topPct = (yAt(series.values[yearIndex], plot) / plot.height) * 100;
    return { editorial: series.editorial, yearIndex, leftPct, topPct };
  }

  function onPointer(event: ReactPointerEvent<SVGSVGElement>, mode: "move" | "down") {
    if (mode === "move" && event.pointerType !== "mouse") return;
    setHover(pick(event));
  }

  const paint = visible.filter((item) => !item.total).reverse();
  const totalLine = visible.find((item) => item.total);
  if (totalLine) paint.push(totalLine);
  if (active) {
    const index = paint.findIndex((item) => item.editorial === active.editorial);
    if (index >= 0) paint.push(paint.splice(index, 1)[0]);
  }

  const shift = !hover ? "-50%" : hover.leftPct < 22 ? "0%" : hover.leftPct > 78 ? "-100%" : "-50%";
  const below = hover ? hover.topPct < 18 : false;

  return (
    <section className="license-chart" aria-label="Licencias por año">
      <h2>Licencias por año</h2>
      <div className="license-chart-plot" ref={plotRef}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_W} ${plot.height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={
            stackedView
              ? "Líneas apiladas de licencias anunciadas de 2022 a 2027."
              : "Líneas de licencias anunciadas de 2022 a 2027. La línea roja es el total."
          }
          onPointerMove={(event) => onPointer(event, "move")}
          onPointerDown={(event) => onPointer(event, "down")}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setHover(null);
          }}
        >
          {plot.ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD_L}
                x2={VB_W - PAD_R}
                y1={yAt(tick, plot)}
                y2={yAt(tick, plot)}
                className={tick === 0 ? "license-chart-axis" : "license-chart-grid"}
              />
              <text
                x={PAD_L - 8}
                y={yAt(tick, plot)}
                className="license-chart-label"
                textAnchor="end"
                dominantBaseline="middle"
              >
                {tick}
              </text>
            </g>
          ))}
          {YEARS.map((year, index) => (
            <text key={year} x={xAt(index)} y={plot.height - 8} className="license-chart-label" textAnchor="middle">
              {year}
            </text>
          ))}
          {stackedView
            ? stacked.map((series, index) => {
                const dim = Boolean(active) && active?.editorial !== series.editorial;
                const on = active?.editorial === series.editorial;
                return (
                  <g key={series.editorial} opacity={dim ? 0.28 : 1}>
                    <path d={stackArea(stacked, index, plot)} fill={series.color} opacity={0.9} />
                    <path
                      d={stackLine(stacked, index, plot)}
                      fill="none"
                      stroke={series.color}
                      strokeWidth={on ? 3.4 : 2.1}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    {on && hover ? (
                      <circle
                        cx={xAt(hover.yearIndex)}
                        cy={yAt(stackAt(stacked, index, hover.yearIndex).top, plot)}
                        r={4.5}
                        fill={series.color}
                        stroke="#ffffff"
                        strokeWidth={1.6}
                        vectorEffect="non-scaling-stroke"
                      />
                    ) : null}
                  </g>
                );
              })
            : null}
          {!stackedView && paint.map((series) => {
            const dim = Boolean(active) && active?.editorial !== series.editorial;
            const on = active?.editorial === series.editorial;
            const path = linePath(series, plot);
            const single = series.from === series.to;
            return (
              <g key={series.editorial} opacity={dim ? 0.14 : 1}>
                {single ? null : (
                  <path
                    d={path}
                    fill="none"
                    stroke={series.stroke}
                    strokeWidth={on ? 3.6 : series.total ? 2.8 : 2.15}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {single || on ? (
                  Array.from({ length: series.to - series.from + 1 }, (_, offset) => series.from + offset)
                    .filter((index) => single || index === hover?.yearIndex)
                    .map((index) => (
                      <circle
                        key={index}
                        cx={xAt(index)}
                        cy={yAt(series.values[index], plot)}
                        r={on ? 4.5 : 4}
                        fill={series.stroke}
                        stroke="#ffffff"
                        strokeWidth={1.6}
                        vectorEffect="non-scaling-stroke"
                      />
                    ))
                ) : null}
              </g>
            );
          })}
        </svg>
        {active && hover ? (
          <div
            className={`license-chart-tip${below ? " is-below" : ""}`}
            style={{ left: `${hover.leftPct}%`, top: `${hover.topPct}%`, ["--tip-shift" as string]: shift }}
          >
            <span
              className={`license-chart-mark${active.text ? " is-text" : ""}${active.ink === "black" ? " is-ink" : ""}`}
              style={{ background: active.color }}
            >
              {active.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={active.logo} alt="" />
              ) : (
                <span>{active.editorial}</span>
              )}
            </span>
            <span className="license-chart-figure">
              <span>{YEARS[hover.yearIndex]}</span>
              <strong>{active.values[hover.yearIndex]}</strong>
            </span>
          </div>
        ) : null}
        <table className="license-chart-sr">
          <caption>Licencias anunciadas por editorial y año. La fila Total suma todas las editoriales.</caption>
          <thead>
            <tr>
              <th>Editorial</th>
              {YEARS.map((year) => (
                <th key={year}>{year}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...model.series, model.total].map((series) => (
              <tr key={series.editorial}>
                <th>{series.editorial}</th>
                {series.values.map((value, index) => (
                  <td key={YEARS[index]}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="license-chart-actions" ref={filterRef}>
        <button type="button" className="license-chart-action" onClick={() => setOpen(true)}>
          Metodología
        </button>
        <button
          type="button"
          className="license-chart-action"
          aria-expanded={filterOpen}
          onClick={() => setFilterOpen((current) => !current)}
        >
          Filtrar
        </button>
        <button
          type="button"
          className="license-chart-action"
          aria-pressed={legend}
          onClick={() => setLegend((current) => !current)}
        >
          Leyenda
        </button>
        <button
          type="button"
          className="license-chart-action"
          aria-label={stackedView ? "Vista de líneas apiladas. Cambiar a líneas sueltas." : "Vista de líneas sueltas. Cambiar a líneas apiladas."}
          onClick={() => {
            setStackedView((current) => !current);
            setHover(null);
          }}
        >
          Vista
        </button>
        {filterOpen ? (
          <div className="license-filter" role="group" aria-label="Editoriales visibles">
            <button
              type="button"
              className="license-filter-all"
              onClick={() => {
                const entries = [model.total, ...options];
                const allOn = entries.every((series) => !hidden.has(series.editorial));
                setHidden(allOn ? new Set(entries.map((series) => series.editorial)) : new Set());
                setHover(null);
              }}
            >
              Marcar/desmarcar todo
            </button>
            {[model.total, ...options].map((series) => (
              <label key={series.editorial}>
                <input
                  type="checkbox"
                  checked={!hidden.has(series.editorial)}
                  onChange={() => {
                    setHidden((current) => {
                      const next = new Set(current);
                      if (next.has(series.editorial)) next.delete(series.editorial);
                      else next.add(series.editorial);
                      return next;
                    });
                    setHover(null);
                  }}
                />
                <span>{series.total ? "TOTAL" : series.editorial}</span>
              </label>
            ))}
          </div>
        ) : null}
      </div>
      {legend ? (
        <ul className="license-legend">
          {visible.length === 0 ? <li className="license-legend-empty">Ninguna editorial visible.</li> : null}
          {[...visible.filter((series) => series.total), ...visible.filter((series) => !series.total).sort((a, b) => a.editorial.localeCompare(b.editorial, "es"))].map((series) => (
            <li key={series.editorial}>
              <span className="license-legend-swatch" style={{ background: stackedView ? series.color : series.stroke }} />
              {series.total ? "TOTAL" : series.editorial}
            </li>
          ))}
        </ul>
      ) : null}
      <dialog
        ref={dialogRef}
        className="license-dialog"
        aria-labelledby={sourcesTitle}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="license-dialog-card">
          <h3 id={sourcesTitle}>Metodología y fuentes</h3>
          <button type="button" className="license-dialog-close" aria-label="Cerrar" onClick={() => dialogRef.current?.close()}>
            ×
          </button>
          <ul>
            <li>Se han tenido en cuenta únicamente las presentaciones realizadas durante el Manga Barcelona, además de las de Ivrea 2022 y 2026.</li>
            <li>Se toma como inicio el Manga Barcelona 2022, coincidiendo con el cambio a Fira de Barcelona.</li>
            <li>En 2024 se suma al cómputo de Distrito Manga una licencia presentada por Salamandra Graphic.</li>
            <li>Las licencias se computan la primera vez que se anuncian en España por esa editorial, independientemente del idioma. Si una obra ya se ha anunciado en catalán, no computará su anuncio en español, y viceversa. Si se anuncia en español y catalán al mismo tiempo solo contará como una licencia.</li>
            <li>
              Los datos de anuncios de 2025 y anteriores se han tomado de{" "}
              <a href="https://listadomanga.es" target="_blank" rel="noreferrer">
                Listado Manga
              </a>
              .
            </li>
          </ul>
        </div>
      </dialog>
    </section>
  );
}
