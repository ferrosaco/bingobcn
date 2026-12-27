"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useAccount } from "@/components/account-session";
import { useI18n } from "@/i18n/language";
import { flushSync } from "react-dom";
import { Check, Download, LayoutGrid, List, Upload } from "lucide-react";

import { CoverFrame } from "@/components/cover-frame";
import { licensesByPublisher, type LicenseAnswer } from "@/data/answers";
import { editionFor, LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";
import { publisherLogo } from "@/data/publishers";
import { displayCoverUrl, proxiedCoverUrl } from "@/lib/cover-url";
import { loadWishlist, saveWishlist } from "@/lib/storage";

function coverSrc(url: string): string {
  return displayCoverUrl(url, "medium");
}

function exportCoverSrc(url: string): string {
  return proxiedCoverUrl(url);
}

function wishKey(editorial: string, title: string): string {
  return `${editorial}\u0000${title}`;
}

export function Wishlist({ year }: { year: EventYear }) {
  const edition = editionFor(year);
  const groups = licensesByPublisher(edition.licenses, edition.quietPublishers).filter(
    (group) => !group.quiet && group.items.length > 0,
  );
  const { user, openAccount, ready: accountReady } = useAccount();
  const { t, te } = useI18n();
  const [selected, setSelected] = useState<string[]>([]);
  const [savedAt, setSavedAt] = useState("");
  const [ready, setReady] = useState(false);
  const [picking, setPicking] = useState(false);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [exporting, setExporting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [publishState, setPublishState] = useState<"idle" | "done">("idle");
  const [notice, setNotice] = useState<string | null>(null);
  const posterRef = useRef<HTMLElement>(null);
  const skipSave = useRef(true);
  const loadId = useRef(0);
  const savedLoadId = useRef(0);

  useEffect(() => {
    if (!accountReady) return;
    let cancelled = false;
    const currentLoad = ++loadId.current;
    setReady(false);
    skipSave.current = true;
    setSelected([]);
    Promise.all([
      loadWishlist(year),
      user
        ? fetch(`/api/wishlist?year=${year}`).then(async (response) => {
            if (!response.ok) return null;
            const data = (await response.json()) as { ids?: string[] | null; updatedAt?: string | null };
            return Array.isArray(data.ids) ? { ids: data.ids, updatedAt: data.updatedAt ?? "" } : null;
          })
        : Promise.resolve(null),
    ])
      .then(([local, remote]) => {
        if (cancelled || currentLoad !== loadId.current) return;
        const localBlank = local.ids.length === 0 && !local.updatedAt;
        const remoteNewer =
          remote &&
          (localBlank ||
            ((remote.updatedAt || "") >= (local.updatedAt || "") &&
              !(remote.ids.length === 0 && local.ids.length > 0 && !remote.updatedAt)));
        const chosen = remoteNewer && remote ? remote : local;
        setSelected(chosen.ids);
        setSavedAt(chosen.updatedAt);
        if (chosen.updatedAt || chosen.ids.length > 0) {
          saveWishlist(chosen.ids, year, chosen.updatedAt).catch(() => undefined);
        }
        if (user && chosen === local && (local.ids.length > 0 || local.updatedAt)) {
          void fetch("/api/wishlist", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ year, ids: local.ids, updatedAt: local.updatedAt || new Date().toISOString() }),
          });
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled && currentLoad === loadId.current) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [accountReady, year, user]);

  useEffect(() => {
    function reload() {
      if (document.visibilityState !== "visible" || !user || picking) return;
      void fetch(`/api/wishlist?year=${year}`)
        .then(async (response) => {
          if (!response.ok) return;
          const data = (await response.json()) as { ids?: string[] | null; updatedAt?: string | null };
          if (!Array.isArray(data.ids)) return;
          const remoteAt = data.updatedAt ?? "";
          if (remoteAt && savedAt && remoteAt < savedAt) return;
          setSelected(data.ids);
          setSavedAt(remoteAt);
        })
        .catch(() => undefined);
    }
    document.addEventListener("visibilitychange", reload);
    window.addEventListener("focus", reload);
    return () => {
      document.removeEventListener("visibilitychange", reload);
      window.removeEventListener("focus", reload);
    };
  }, [year, user, picking, savedAt]);

  useEffect(() => {
    if (!ready) return;
    if (skipSave.current || savedLoadId.current !== loadId.current) {
      skipSave.current = false;
      savedLoadId.current = loadId.current;
      return;
    }
    const updatedAt = new Date().toISOString();
    setSavedAt(updatedAt);
    saveWishlist(selected, year, updatedAt).catch(() => undefined);
    if (!user) return;
    const timeout = window.setTimeout(() => {
      void fetch("/api/wishlist", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, ids: selected, updatedAt }),
      });
    }, 300);
    const flush = () => {
      void fetch("/api/wishlist", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, ids: selected, updatedAt }),
        keepalive: true,
      });
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("pagehide", flush);
    };
  }, [ready, selected, year, user]);

  useEffect(() => {
    setPublishState("idle");
  }, [selected, year]);

  if (groups.length === 0) {
    return (
      <section className="wishlist" id="deseos" aria-label={t("list.heading")}>
        <h2>
          {t("list.heading")}
          <span className="wishlist-tag">#wishlistBCN{String(year).slice(-2)}</span>
        </h2>
        <p>{t("list.emptyLicenses")}</p>
      </section>
    );
  }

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
  const posterBands = packPoster(mosaic);
  const poster = posterMetrics(posterBands);

  async function publishList() {
    if (selected.length === 0) return;
    if (!user) {
      openAccount(t("list.signInPublish"));
      return;
    }
    setNotice(null);
    const items = selected.map((id) => {
      const [editorial, title] = id.split("\u0000");
      return { editorial: editorial ?? "", title: title ?? "" };
    });
    const response = await fetch("/api/feed/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, items }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount(t("list.signInPublish"));
      return;
    }
    if (!response.ok) {
      setNotice(data.error ? te(data.error) : t("bingo.publishFailed"));
      return;
    }
    setPublishState("done");
  }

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
        style: {
          position: "relative",
          left: "0px",
          top: "0px",
          opacity: "1",
          transform: "none",
        },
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
    <section className="wishlist" id="deseos" aria-label={t("list.heading")}>
      <h2>
        {t("list.heading")}
        <span className="wishlist-tag">#wishlistBCN{String(year).slice(-2)}</span>
      </h2>
      <div className="wishlist-card">
        <div className="wishlist-actions">
          <button type="button" className="wishlist-add" onClick={() => setPicking((open) => !open)}>
            {picking ? t("list.done") : t("list.edit")}
          </button>
          {picking ? (
            <button
              type="button"
              className="wishlist-clear"
              onClick={() => setSelected([])}
              disabled={selected.length === 0}
            >
              {t("bingo.clear")}
            </button>
          ) : null}
          <button
            type="button"
            className="wishlist-export"
            onClick={exportImage}
            disabled={mosaic.length === 0 || exporting}
          >
            <Download />
            {exporting ? t("bingo.exporting") : t("bingo.export")}
          </button>
          {year === LATEST_EVENT_YEAR && !picking ? (
            <button
              type="button"
              className={publishState === "done" ? "wishlist-publish is-done" : "wishlist-publish"}
              onClick={() => {
                if (publishState !== "done") void publishList();
              }}
              disabled={selected.length === 0}
            >
              {publishState === "done" ? <Check /> : <Upload />}
              {publishState === "done" ? t("bingo.uploaded") : t("bingo.upload")}
            </button>
          ) : null}
          <button
            type="button"
            className="wishlist-layout"
            aria-label={layout === "grid" ? t("list.viewList") : t("list.viewGrid")}
            onClick={() => setLayout((mode) => (mode === "grid" ? "list" : "grid"))}
          >
            {layout === "grid" ? <List /> : <LayoutGrid />}
          </button>
        </div>
        {notice ? <p className="wishlist-empty">{notice}</p> : null}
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
          <p className="wishlist-empty">{t("list.empty")}</p>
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
            <p>{t("list.saveHint")}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt={t("list.exportedAlt")} />
            <a href={previewUrl} download="lista-de-deseos.png">
              {t("list.download")}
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
                {t("list.posterTitle")}
                <span className="wishlist-tag">
                  #wishlistBCN{String(year).slice(-2)}
                  {user ? t("bingo.hashBy", { username: user.username }) : ""}
                  {t("bingo.invite")}
                </span>
              </h2>
            </header>
            <div className="wishlist-poster-rows">
              {posterBands.map((band) => {
                const lead = band.lead.map((box) => <PosterCard key={box.key} box={box} />);
                if (band.shelves.length === 0) {
                  return (
                    <div className="wishlist-poster-row" key={band.lead.map((box) => box.key).join("|")}>
                      {lead}
                    </div>
                  );
                }
                return (
                  <div className="wishlist-poster-band" key={band.lead.map((box) => box.key).join("|")}>
                    {lead}
                    <div className="wishlist-poster-side">
                      {band.shelves.map((shelf) => (
                        <div className="wishlist-poster-row" key={shelf.map((box) => box.key).join("|")}>
                          {shelf.map((box) => (
                            <PosterCard key={box.key} box={box} />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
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
  key: string;
  editorial: string;
  items: LicenseAnswer[];
  tone: "red" | "blue";
  columns: number;
};

type PosterBand = {
  lead: PosterBox[];
  shelves: PosterBox[][];
};

function boxSpan(count: number): number {
  return Math.max(1, Math.ceil(count / POSTER_PER_ROW));
}

/** 13 se dibuja a 7 columnas y la segunda fila lleva las 6 que sobran. */
function boxColumns(count: number): number {
  return Math.ceil(count / boxSpan(count));
}

function packPoster(groups: { editorial: string; items: LicenseAnswer[] }[]) {
  const pending = groups.map((group) => ({ ...group }));
  const bands: PosterBand[] = [];
  let tone = 0;

  function take(index: number): PosterBox {
    const group = pending.splice(index, 1)[0];
    const box: PosterBox = {
      key: group.editorial,
      editorial: group.editorial,
      items: group.items,
      tone: tone % 2 === 0 ? "red" : "blue",
      columns: boxColumns(group.items.length),
    };
    tone += 1;
    return box;
  }

  function fillShelf(capacity: number): PosterBox[] {
    const shelf: PosterBox[] = [];
    let used = 0;
    while (used < capacity && pending.length > 0) {
      const nextCount = pending[0].items.length;
      if (boxSpan(nextCount) === 1 && used + boxColumns(nextCount) <= capacity) {
        shelf.push(take(0));
        used += boxColumns(nextCount);
        continue;
      }
      let best = -1;
      let bestCount = 0;
      for (let index = 0; index < pending.length; index += 1) {
        const count = pending[index].items.length;
        if (boxSpan(count) > 1 || used + boxColumns(count) > capacity) continue;
        if (count > bestCount) {
          best = index;
          bestCount = count;
        }
      }
      if (best < 0) break;
      shelf.push(take(best));
      used += boxColumns(bestCount);
    }
    return shelf;
  }

  while (pending.length > 0) {
    const count = pending[0].items.length;
    if (boxSpan(count) === 1) {
      bands.push({ lead: fillShelf(POSTER_PER_ROW), shelves: [] });
      continue;
    }
    const lead = take(0);
    const free = POSTER_PER_ROW - lead.columns;
    const shelves: PosterBox[][] = [];
    for (let row = 0; row < boxSpan(lead.items.length) && free > 0; row += 1) {
      const shelf = fillShelf(free);
      if (shelf.length === 0) break;
      shelves.push(shelf);
    }
    bands.push({ lead: [lead], shelves });
  }
  absorbSideShelves(bands);
  paintPoster(bands);
  return bands;
}

function shelfRooms(band: PosterBand): number[] {
  const span = boxSpan(band.lead[0].items.length);
  const free = POSTER_PER_ROW - band.lead[0].columns;
  return Array.from({ length: span }, (_, index) => {
    const used = (band.shelves[index] ?? []).reduce((sum, box) => sum + box.columns, 0);
    return free - used;
  });
}

/** Reparte una fila suelta en los huecos de una caja alta si así desaparece esa fila. */
function absorbSideShelves(bands: PosterBand[]) {
  let moved = true;
  while (moved) {
    moved = false;
    for (let index = 0; index < bands.length && !moved; index += 1) {
      const band = bands[index];
      if (band.lead.length !== 1 || boxSpan(band.lead[0].items.length) < 2) continue;
      if (POSTER_PER_ROW - band.lead[0].columns <= 0) continue;
      for (let source = 0; source < bands.length && !moved; source += 1) {
        if (source === index) continue;
        const other = bands[source];
        if (other.shelves.length > 0 || other.lead.some((box) => boxSpan(box.items.length) > 1)) continue;
        const rooms = shelfRooms(band);
        const slots: number[] = [];
        for (const box of other.lead) {
          const slot = rooms.findIndex((room) => room >= box.columns);
          if (slot < 0) break;
          rooms[slot] -= box.columns;
          slots.push(slot);
        }
        if (slots.length !== other.lead.length) continue;
        other.lead.forEach((box, boxIndex) => {
          const slot = slots[boxIndex];
          if (!band.shelves[slot]) band.shelves[slot] = [];
          band.shelves[slot].push(box);
        });
        bands.splice(source, 1);
        moved = true;
      }
    }
  }
}

function paintPoster(bands: PosterBand[]) {
  let tone = 0;
  const paint = (box: PosterBox) => {
    box.tone = tone % 2 === 0 ? "red" : "blue";
    tone += 1;
  };
  for (const band of bands) {
    band.lead.forEach(paint);
    for (const shelf of band.shelves) shelf.forEach(paint);
  }
}

function posterMetrics(bands: PosterBand[]) {
  const columnsOf = (boxes: PosterBox[]) => boxes.reduce((sum, box) => sum + box.columns, 0);
  const widest = bands.reduce((max, band) => {
    const side = band.shelves.reduce((widestShelf, shelf) => Math.max(widestShelf, columnsOf(shelf)), 0);
    return Math.max(max, columnsOf(band.lead) + side);
  }, 1);
  const cover = widest <= 3 ? 196 : widest <= 5 ? 164 : widest <= 8 ? 136 : 112;
  const gap = 14;
  const boxPad = 32;
  const rowGap = 16;
  const rowPixels = (boxes: PosterBox[]) => {
    const boxesWidth = boxes.reduce(
      (sum, box) => sum + box.columns * cover + Math.max(0, box.columns - 1) * gap + boxPad,
      0,
    );
    return boxesWidth + Math.max(0, boxes.length - 1) * rowGap;
  };
  const content = bands.reduce((max, band) => {
    const lead = rowPixels(band.lead);
    const side = band.shelves.reduce((widestShelf, shelf) => Math.max(widestShelf, rowPixels(shelf)), 0);
    return Math.max(max, lead + (side > 0 ? rowGap + side : 0));
  }, cover + boxPad);
  return {
    cover,
    title: Math.max(13, Math.round(cover * 0.11)),
    width: Math.max(1280, 80 + content),
  };
}

function PosterCard({ box }: { box: PosterBox }) {
  const logo = publisherLogo(box.editorial);
  const tall = box.items.length > box.columns;
  return (
    <section
      className={`wishlist-poster-box is-${box.tone}${tall ? " is-tall" : ""}`}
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
      <div className="wishlist-poster-stack">
        <div className="wishlist-poster-covers">
          {box.items.map((item) => (
            <div className="wishlist-poster-item" key={wishKey(box.editorial, item.title)}>
              {item.coverUrl ? <CoverFrame src={exportCoverSrc(item.coverUrl)} badge={item.coverBadge} loading="eager" /> : null}
              <p>{item.title}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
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
