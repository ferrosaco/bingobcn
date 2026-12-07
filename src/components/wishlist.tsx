"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Download, LayoutGrid, List, Pencil } from "lucide-react";

import { CoverFrame } from "@/components/cover-frame";
import { licensesByPublisher, type LicenseAnswer } from "@/data/answers";
import { publisherLogo } from "@/data/publishers";
import { loadWishlist, saveWishlist } from "@/lib/storage";

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function wishKey(editorial: string, title: string): string {
  return `${editorial}\u0000${title}`;
}

export function Wishlist() {
  const groups = licensesByPublisher().filter((group) => !group.quiet && group.items.length > 0);
  const [selected, setSelected] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [picking, setPicking] = useState(false);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [exporting, setExporting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const posterRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadWishlist()
      .then((ids) => {
        if (!cancelled) setSelected(ids);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveWishlist(selected).catch(() => undefined);
  }, [ready, selected]);

  if (groups.length === 0) return null;

  const chosen = new Set(selected);
  function toggle(key: string) {
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  const mosaic = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => chosen.has(wishKey(group.editorial, item.title))),
    }))
    .filter((group) => group.items.length > 0);
  const posterRows = packPoster(mosaic);
  const poster = posterMetrics(posterRows);

  async function exportImage() {
    if (mosaic.length === 0) return;
    flushSync(() => setExporting(true));
    const node = posterRef.current;
    if (!node) {
      setExporting(false);
      return;
    }
    try {
      await document.fonts.ready;
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      node.querySelectorAll(".wishlist-poster-item p").forEach((title) => {
        clampPosterTitle(title);
      });
      await Promise.all([...node.querySelectorAll("img")].map((image) => image.decode().catch(() => undefined)));
      const { domToBlob } = await import("modern-screenshot");
      const blob = await domToBlob(node, {
        scale: 2,
        backgroundColor: "#e7f7fc",
      });
      if (!blob) throw new Error("export vacía");
      const url = URL.createObjectURL(blob);
      setPreviewUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });
      const link = document.createElement("a");
      link.href = url;
      link.download = "lista-de-deseos.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setPreviewUrl(null);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="wishlist" id="deseos" aria-label="Tu lista de deseos">
      <h2>
        Tu lista de deseos
        <span className="wishlist-tag">#wishlistBCN26</span>
      </h2>
      <div className="wishlist-card">
        <div className="wishlist-actions">
          <button type="button" className="wishlist-add" onClick={() => setPicking((open) => !open)}>
            {picking ? null : <Pencil />}
            {picking ? "Listo" : "Editar"}
          </button>
          <button
            type="button"
            className="wishlist-export"
            onClick={exportImage}
            disabled={mosaic.length === 0 || exporting}
          >
            <Download />
            {exporting ? "Exportando…" : "Exportar imagen"}
          </button>
          <button
            type="button"
            className="wishlist-layout"
            aria-label={layout === "grid" ? "Ver en lista" : "Ver en cuadrícula"}
            onClick={() => setLayout((mode) => (mode === "grid" ? "list" : "grid"))}
          >
            {layout === "grid" ? <List /> : <LayoutGrid />}
          </button>
        </div>
        {picking ? (
          <div className="wishlist-picker">
            {groups.map((group) => (
              <div key={group.editorial}>
                <p className="wishlist-picker-publisher">{group.editorial}</p>
                <ul>
                  {group.items.map((item) => (
                    <PickerRow
                      key={wishKey(group.editorial, item.title)}
                      item={item}
                      on={chosen.has(wishKey(group.editorial, item.title))}
                      onToggle={() => toggle(wishKey(group.editorial, item.title))}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
        {mosaic.length === 0 ? (
          <p className="wishlist-empty">Todavía no has añadido ningún título.</p>
        ) : (
          mosaic.map((group) => {
            const logo = publisherLogo(group.editorial);
            return (
              <article className="wishlist-group" key={group.editorial}>
                <header className="wishlist-band">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt={group.editorial} />
                  ) : (
                    <span>{group.editorial}</span>
                  )}
                  <p className="wishlist-count">{group.items.length}</p>
                </header>
                <ul className={layout === "grid" ? "wishlist-mosaic" : "wishlist-lines"}>
                  {group.items.map((item) => (
                    <li key={wishKey(group.editorial, item.title)}>
                      {item.coverUrl ? (
                        <CoverFrame src={coverSrc(item.coverUrl)} badge={item.coverBadge} />
                      ) : (
                        <span className="hits-missing" />
                      )}
                      <p>{item.title}</p>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })
        )}
        {previewUrl ? (
          <div className="wishlist-preview">
            <p>En el móvil, mantén pulsada la imagen para guardarla.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Lista de deseos exportada" />
            <a href={previewUrl} download="lista-de-deseos.png">
              Descargar PNG
            </a>
          </div>
        ) : null}
      </div>
      {exporting ? (
        <div className="wishlist-poster-host">
          <article
            className="wishlist-poster"
            ref={posterRef}
            aria-hidden="true"
            style={
              {
                "--poster-cover": `${poster.cover}px`,
                "--poster-title": `${poster.title}px`,
                width: `${poster.width}px`,
              } as CSSProperties
            }
          >
            <header className="wishlist-poster-head">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="wishlist-poster-mark" src="/manga-barcelona-logo.png" alt="Manga Barcelona" />
              <h2>
                Mi lista de deseos
                <span className="wishlist-tag">#wishlistBCN26 · Haz el tuyo en bingobcn.vercel.app</span>
              </h2>
            </header>
            <div className="wishlist-poster-rows">
              {posterRows.map((row) => (
                <div className="wishlist-poster-row" key={row.map((box) => box.editorial).join("|")}>
                  {row.map((box) => {
                    const logo = publisherLogo(box.editorial);
                    return (
                      <section
                        className={`wishlist-poster-box is-${box.tone}`}
                        key={box.editorial}
                        style={{ "--box-cols": box.columns } as CSSProperties}
                      >
                        <header className="wishlist-poster-logo">
                          {logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={logo} alt={box.editorial} />
                          ) : (
                            <span>{box.editorial}</span>
                          )}
                          <p className="wishlist-poster-count">{box.items.length}</p>
                        </header>
                        <div className="wishlist-poster-covers">
                          {box.items.map((item) => (
                            <div className="wishlist-poster-item" key={wishKey(box.editorial, item.title)}>
                              {item.coverUrl ? (
                                <CoverFrame src={coverSrc(item.coverUrl)} badge={item.coverBadge} />
                              ) : null}
                              <p>{item.title}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>
              ))}
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
}

const POSTER_PER_ROW = 10;

/** Tres líneas en el póster. El recorte lleva el carácter, porque la captura no pinta el ellipsis de CSS. */
function clampPosterTitle(title: Element) {
  if (!(title instanceof HTMLElement)) return;
  const full = title.textContent ?? "";
  title.textContent = full;
  if (title.scrollHeight <= title.clientHeight + 1) return;
  let low = 0;
  let high = full.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    title.textContent = `${full.slice(0, mid).trimEnd()}…`;
    if (title.scrollHeight <= title.clientHeight + 1) low = mid;
    else high = mid - 1;
  }
  title.textContent = `${full.slice(0, low).trimEnd()}…`;
}

type PosterBox = {
  editorial: string;
  items: LicenseAnswer[];
  tone: "red" | "blue";
  columns: number;
};

function packPoster(groups: { editorial: string; items: LicenseAnswer[] }[]) {
  const pending = groups.map((group) => ({ ...group }));
  const rows: PosterBox[][] = [];
  let tone = 0;

  function take(index: number): PosterBox {
    const group = pending.splice(index, 1)[0];
    const count = group.items.length;
    const box: PosterBox = {
      editorial: group.editorial,
      items: group.items,
      tone: tone % 2 === 0 ? "red" : "blue",
      columns: Math.min(count, POSTER_PER_ROW),
    };
    tone += 1;
    return box;
  }

  while (pending.length > 0) {
    const row: PosterBox[] = [];
    let used = 0;
    const first = pending[0].items.length;
    row.push(take(0));
    used = first > POSTER_PER_ROW ? POSTER_PER_ROW : first;

    while (used < POSTER_PER_ROW && pending.length > 0) {
      const next = pending[0].items.length;
      if (next <= POSTER_PER_ROW && used + next <= POSTER_PER_ROW) {
        row.push(take(0));
        used += next;
        continue;
      }
      let best = -1;
      let bestCount = 0;
      for (let index = 0; index < pending.length; index += 1) {
        const count = pending[index].items.length;
        if (count > POSTER_PER_ROW || used + count > POSTER_PER_ROW) continue;
        if (count > bestCount) {
          best = index;
          bestCount = count;
        }
      }
      if (best < 0) break;
      row.push(take(best));
      used += bestCount;
    }
    rows.push(row);
  }
  return rows;
}

function posterMetrics(rows: PosterBox[][]) {
  const widest = rows.reduce((max, row) => Math.max(max, row.reduce((sum, box) => sum + box.columns, 0)), 1);
  const cover = widest <= 3 ? 196 : widest <= 5 ? 164 : widest <= 8 ? 136 : 112;
  const gap = 14;
  const boxPad = 32;
  const rowGap = 16;
  const content = rows.reduce((max, row) => {
    const boxes = row.reduce((sum, box) => sum + box.columns * cover + Math.max(0, box.columns - 1) * gap + boxPad, 0);
    return Math.max(max, boxes + Math.max(0, row.length - 1) * rowGap);
  }, cover + boxPad);
  return {
    cover,
    title: Math.max(13, Math.round(cover * 0.11)),
    width: Math.max(1280, 80 + content),
  };
}

function PickerRow({
  item,
  on,
  onToggle,
}: {
  item: LicenseAnswer;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button type="button" className={on ? "wishlist-row is-on" : "wishlist-row"} onClick={onToggle}>
        {item.coverUrl ? (
          <CoverFrame src={coverSrc(item.coverUrl)} badge={item.coverBadge} />
        ) : (
          <span />
        )}
        <span>{item.title}</span>
      </button>
    </li>
  );
}
