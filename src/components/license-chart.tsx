"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { licensesByPublisher } from "@/data/answers";
import { LICENSE_HISTORY } from "@/data/license-history";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";

const YEARS = [2022, 2023, 2024, 2025, 2026] as const;
const TOTAL_KEY = "Total";
const TOTAL_COLOR = "#ff2438";
const MISSING_COLOR = "#8b97a3";

const VB_W = 520;
const VB_H = 340;
const PAD_L = 40;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 32;

type Series = {
  editorial: string;
  color: string;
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

function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const channel = (value: number) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  const r = channel(parseInt(n.slice(0, 2), 16) / 255);
  const g = channel(parseInt(n.slice(2, 4), 16) / 255);
  const b = channel(parseInt(n.slice(4, 6), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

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

function niceScale(maxValue: number): { max: number; step: number } {
  const rough = Math.max(10, maxValue);
  const step = rough <= 60 ? 10 : rough <= 120 ? 20 : 30;
  return { max: Math.ceil(rough / step) * step, step };
}

function xAt(index: number): number {
  const inner = VB_W - PAD_L - PAD_R;
  return PAD_L + (inner * index) / (YEARS.length - 1);
}

function yAt(value: number, max: number): number {
  const inner = VB_H - PAD_T - PAD_B;
  return PAD_T + inner * (1 - value / max);
}

function linePath(series: Series, max: number): string {
  let path = "";
  for (let index = series.from; index <= series.to; index += 1) {
    const command = index === series.from ? "M" : "L";
    path += `${command}${xAt(index).toFixed(2)} ${yAt(series.values[index], max).toFixed(2)}`;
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
  const svgRef = useRef<SVGSVGElement>(null);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<Hover | null>(null);

  const model = useMemo(() => {
    const current = new Map(licensesByPublisher().map((group) => [group.editorial, group.items.length]));
    const rows = new Map<string, number[]>();
    for (const row of LICENSE_HISTORY) {
      rows.set(row.editorial, [...row.counts, current.get(row.editorial) ?? 0]);
    }
    for (const [editorial, count] of current) {
      if (count > 0 && !rows.has(editorial)) rows.set(editorial, [0, 0, 0, 0, count]);
    }

    const series: Series[] = [];
    for (const [editorial, values] of rows) {
      const span = drawnSpan(values);
      if (!span) continue;
      const logo = publisherLogo(editorial);
      series.push({
        editorial,
        color: logo ? publisherColor(editorial) : MISSING_COLOR,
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
      logo: null,
      ink: "white",
      text: true,
      total: true,
      values: totals,
      from: 0,
      to: YEARS.length - 1,
    };
    const peak = Math.max(total.values.reduce((max, value) => Math.max(max, value), 0), 1);
    return { series, total, scale: niceScale(peak) };
  }, []);

  const active = hover ? [model.total, ...model.series].find((item) => item.editorial === hover.editorial) : null;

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
    const threshold = 16 / matrix.a;
    let best: { series: Series; distance: number; point: boolean } | null = null;
    for (const series of [model.total, ...model.series]) {
      let distance = Infinity;
      if (series.from === series.to) {
        distance = Math.hypot(px - xAt(series.from), py - yAt(series.values[series.from], model.scale.max));
      } else {
        for (let index = series.from; index < series.to; index += 1) {
          distance = Math.min(
            distance,
            distanceToSegment(
              px,
              py,
              xAt(index),
              yAt(series.values[index], model.scale.max),
              xAt(index + 1),
              yAt(series.values[index + 1], model.scale.max),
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
    const topPct = (yAt(series.values[yearIndex], model.scale.max) / VB_H) * 100;
    return { editorial: series.editorial, yearIndex, leftPct, topPct };
  }

  function onPointer(event: ReactPointerEvent<SVGSVGElement>, mode: "move" | "down") {
    if (mode === "move" && event.pointerType !== "mouse") return;
    setHover(pick(event));
  }

  const paint = [...model.series].reverse();
  paint.push(model.total);
  if (active) {
    const index = paint.findIndex((item) => item.editorial === active.editorial);
    if (index >= 0) paint.push(paint.splice(index, 1)[0]);
  }

  const ticks: number[] = [];
  for (let value = 0; value <= model.scale.max; value += model.scale.step) ticks.push(value);

  const shift = !hover ? "-50%" : hover.leftPct < 22 ? "0%" : hover.leftPct > 78 ? "-100%" : "-50%";
  const below = hover ? hover.topPct < 18 : false;

  return (
    <section className="license-chart" aria-label="Licencias por año">
      <h2>Licencias por año</h2>
      <div className="license-chart-plot">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          role="img"
          aria-label="Líneas de licencias anunciadas de 2022 a 2026. La línea roja es el total."
          onPointerMove={(event) => onPointer(event, "move")}
          onPointerDown={(event) => onPointer(event, "down")}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setHover(null);
          }}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD_L}
                x2={VB_W - PAD_R}
                y1={yAt(tick, model.scale.max)}
                y2={yAt(tick, model.scale.max)}
                className={tick === 0 ? "license-chart-axis" : "license-chart-grid"}
              />
              <text
                x={PAD_L - 8}
                y={yAt(tick, model.scale.max)}
                className="license-chart-label"
                textAnchor="end"
                dominantBaseline="middle"
              >
                {tick}
              </text>
            </g>
          ))}
          {YEARS.map((year, index) => (
            <text key={year} x={xAt(index)} y={VB_H - 8} className="license-chart-label" textAnchor="middle">
              {year}
            </text>
          ))}
          {paint.map((series) => {
            const dim = Boolean(active) && active?.editorial !== series.editorial;
            const on = active?.editorial === series.editorial;
            const light = !series.text && luminance(series.color) > 0.62;
            const path = linePath(series, model.scale.max);
            const single = series.from === series.to;
            return (
              <g key={series.editorial} opacity={dim ? 0.14 : 1}>
                {light && !single ? (
                  <path d={path} className="license-chart-halo" vectorEffect="non-scaling-stroke" />
                ) : null}
                {single ? null : (
                  <path
                    d={path}
                    fill="none"
                    stroke={series.color}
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
                        cy={yAt(series.values[index], model.scale.max)}
                        r={on ? 4.5 : 4}
                        fill={series.color}
                        stroke={light ? "#17324c" : "#ffffff"}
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
      <button type="button" className="license-sources" onClick={() => setOpen(true)}>
        Metodología y fuentes
      </button>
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
            <li>En 2024 se suma al cómputo de Distrito Manga una licencia presentada por Salamandra Graphic.</li>
            <li>Se computan solo las licencias en español.</li>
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
