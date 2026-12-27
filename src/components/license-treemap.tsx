"use client";

import { licensesByPublisher } from "@/data/answers";
import { useI18n } from "@/i18n/language";
import { editionFor, type EventYear } from "@/data/event-years";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";

type Box = {
  editorial: string;
  count: number;
  color: string;
  logo: string | null;
  light: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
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

function worst(row: { area: number }[], side: number): number {
  const sum = row.reduce((total, item) => total + item.area, 0);
  const max = Math.max(...row.map((item) => item.area));
  const min = Math.min(...row.map((item) => item.area));
  const side2 = side * side;
  return Math.max((side2 * max) / (sum * sum), (sum * sum) / (side2 * min));
}

function treemap(entries: { editorial: string; count: number }[]): Box[] {
  const total = entries.reduce((sum, entry) => sum + entry.count, 0);
  if (total <= 0) return [];
  const width = 100;
  const height = 100;
  let remaining = entries
    .map((entry) => ({
      ...entry,
      area: (entry.count / total) * width * height,
    }))
    .sort((a, b) => b.area - a.area);
  const placed: Box[] = [];
  let x = 0;
  let y = 0;
  let w = width;
  let h = height;

  while (remaining.length > 0 && w > 0.01 && h > 0.01) {
    const side = Math.min(w, h);
    const row = [remaining[0]];
    let index = 1;
    while (index < remaining.length && worst([...row, remaining[index]], side) <= worst(row, side)) {
      row.push(remaining[index]);
      index += 1;
    }
    const rowArea = row.reduce((sum, item) => sum + item.area, 0);
    if (w >= h) {
      const strip = rowArea / h;
      let cursor = y;
      for (const item of row) {
        const rh = item.area / strip;
        placed.push(box(item, x, cursor, strip, rh));
        cursor += rh;
      }
      x += strip;
      w -= strip;
    } else {
      const strip = rowArea / w;
      let cursor = x;
      for (const item of row) {
        const rw = item.area / strip;
        placed.push(box(item, cursor, y, rw, strip));
        cursor += rw;
      }
      y += strip;
      h -= strip;
    }
    remaining = remaining.slice(row.length);
  }
  return placed;
}

function box(
  item: { editorial: string; count: number },
  x: number,
  y: number,
  w: number,
  h: number,
): Box {
  const color = publisherColor(item.editorial);
  return {
    editorial: item.editorial,
    count: item.count,
    color,
    logo: publisherLogo(item.editorial),
    light: luminance(color) > 0.45,
    x,
    y,
    w,
    h,
  };
}

export function LicenseTreemap({ year }: { year: EventYear }) {
  const { t } = useI18n();
  const edition = editionFor(year);
  const entries = licensesByPublisher(edition.licenses, edition.quietPublishers)
    .filter((group) => group.items.length > 0)
    .map((group) => ({ editorial: group.editorial, count: group.items.length }));
  const boxes = treemap(entries);
  if (boxes.length === 0) return null;

  return (
    <section className="license-map" aria-label={t("stats.byPublisher")}>
      <h2>{t("stats.byPublisher")}</h2>
      <p className="hits-note">{t("stats.treemapNote")}</p>
      <div className="license-map-board">
        {boxes.map((item) => (
          <div
            key={item.editorial}
            className="license-map-cell"
            data-tone={item.light ? "light" : "dark"}
            data-logo={publisherLogoInk(item.editorial)}
            style={{
              left: item.x <= 0 ? "0" : `calc(${item.x}% - 0.5px)`,
              top: item.y <= 0 ? "0" : `calc(${item.y}% - 0.5px)`,
              width: `calc(${item.w}% + 1px)`,
              height: `calc(${item.h}% + 1px)`,
              background: item.color,
            }}
            title={`${item.editorial}: ${item.count}`}
            aria-label={t("stats.publisherCount", {
              editorial: item.editorial,
              count: item.count,
              noun: item.count === 1 ? t("stats.licenseOne") : t("stats.licenseMany"),
            })}
          >
            {item.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.logo} alt="" />
            ) : (
              <span className="license-map-name">{item.editorial}</span>
            )}
            <span className="license-map-count">{item.count}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
