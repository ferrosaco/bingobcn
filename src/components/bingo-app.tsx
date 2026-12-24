"use client";

import { ArrowUp, Dices, Download, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AccountFeed } from "@/components/account-feed";
import { CellPicker } from "@/components/cell-picker";
import { HitsGallery } from "@/components/hits-gallery";
import { LicenseChart } from "@/components/license-chart";
import { LicenseTreemap } from "@/components/license-treemap";
import { Wishlist } from "@/components/wishlist";
import { Button } from "@/components/ui/button";
import type { AnilistWork } from "@/lib/anilist";
import { CELL_COUNT, cellDescription } from "@/lib/board";
import { editionFor, DEFAULT_EVENT_YEAR, EVENT_YEARS, type EventYear } from "@/data/event-years";
import { OTHER_EDITORIAL, PUBLISHERS, isPublisher, publisherLogo } from "@/data/publishers";
import { blobAsImage, blobToDataUrl, fileToCover } from "@/lib/covers";
import { scoreBoard } from "@/lib/score";
import { loadBoard, saveBoard } from "@/lib/storage";

type Slot = { url: string; blob: Blob } | null;

function emptySlots(): Slot[] {
  return Array.from({ length: CELL_COUNT }, () => null);
}

function emptyTitles(): string[] {
  return Array.from({ length: CELL_COUNT }, () => "");
}

function emptyEditorials(): string[] {
  return Array.from({ length: CELL_COUNT }, () => "");
}

function emptyFlags(): boolean[] {
  return Array.from({ length: CELL_COUNT }, () => false);
}

function customEditorialFlags(values: string[]): boolean[] {
  return values.map((value) => value !== "" && !isPublisher(value));
}

function EditorialBand({ name, correct }: { name: string; correct: boolean }) {
  const logo = publisherLogo(name);
  const [failed, setFailed] = useState(false);
  const large = name === "Sekai Editorial" || name === "Ivrea" || name === "Satori Ediciones";
  const fill = name === "Ediciones Tomodomo";
  const larger =
    name === "Devir Manga" ||
    name === "Kibook Ediciones" ||
    name === "Norma Editorial" ||
    name === "Ooso Còmic" ||
    name === "Pika Ediciones" ||
    name === "Panini Manga" ||
    name === "Milky Way Ediciones";
  return (
    <span className={correct ? "editorial-band editorial-band-correct" : "editorial-band"}>
      {logo && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={
            fill
              ? "editorial-logo editorial-logo-fill"
              : larger
                ? "editorial-logo editorial-logo-xl"
                : large
                  ? "editorial-logo editorial-logo-lg"
                  : "editorial-logo"
          }
          src={logo}
          alt={name}
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{name}</span>
      )}
    </span>
  );
}

function XLogo() {
  return (
    <svg className="credit-logo credit-logo-x" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

function BlueskyLogo() {
  return (
    <svg className="credit-logo credit-logo-bsky" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8z"
      />
    </svg>
  );
}

function Heart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#ff8eae"
        stroke="#ffffff"
        strokeWidth="1.2"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
    </svg>
  );
}

function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#ffff8e"
        stroke="#ffffff"
        strokeWidth="1.2"
        d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
      />
    </svg>
  );
}

export function BingoApp() {
  const [year, setYear] = useState<EventYear>(DEFAULT_EVENT_YEAR);
  const edition = editionFor(year);
  const [slots, setSlots] = useState<Slot[]>(emptySlots);
  const [titles, setTitles] = useState<string[]>(emptyTitles);
  const [editorials, setEditorials] = useState<string[]>(emptyEditorials);
  const [otherEditorial, setOtherEditorial] = useState<boolean[]>(emptyFlags);
  const [keepStored, setKeepStored] = useState<boolean[]>(emptyFlags);
  const [showAnswers, setShowAnswers] = useState(true);
  const [score, setScore] = useState("");
  const [picker, setPicker] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<number | null>(null);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 160);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setHydrated(false);
    setSlots(emptySlots());
    setTitles(emptyTitles());
    setEditorials(emptyEditorials());
    loadBoard(year)
      .then(({ record, unreadable }) => {
        if (cancelled) return;
        if (record) {
          const next = emptySlots();
          const preserve = emptyFlags();
          record.images.forEach((blob, index) => {
            if (index >= CELL_COUNT) return;
            if (unreadable[index]) {
              preserve[index] = true;
              return;
            }
            if (!blob) return;
            try {
              next[index] = { blob, url: URL.createObjectURL(blob) };
            } catch {
              preserve[index] = true;
            }
          });
          setSlots(next);
          setKeepStored(preserve);
          setScore(record.score ?? "");
          const storedTitles = emptyTitles();
          record.titles?.forEach((title, index) => {
            if (index < CELL_COUNT && typeof title === "string") storedTitles[index] = title;
          });
          setTitles(storedTitles);
          const storedEditorials = emptyEditorials();
          record.editorials?.forEach((editorial, index) => {
            if (index < CELL_COUNT && typeof editorial === "string") storedEditorials[index] = editorial;
          });
          setEditorials(storedEditorials);
          setOtherEditorial(customEditorialFlags(storedEditorials));
          if (preserve.some(Boolean)) {
            setNotice(
              "Algunas fotos no se han podido abrir. No las he vuelto a guardar, para no borrar lo que aún esté en este dispositivo.",
            );
          }
        }
        setHydrated(true);
      })
      .catch(() => {
        if (cancelled) return;
        setNotice("No se ha podido recuperar el cartón guardado en este dispositivo.");
      });

    return () => {
      cancelled = true;
      slotsRef.current.forEach((slot) => {
        if (slot) URL.revokeObjectURL(slot.url);
      });
    };
  }, [year]);

  useEffect(() => {
    if (!hydrated) return;
    const timeout = window.setTimeout(() => {
      saveBoard(
        {
          images: slots.map((slot) => slot?.blob ?? null),
          score,
          titles,
          editorials,
        },
        keepStored,
        year,
      ).catch(() => {
        setNotice("No se ha podido guardar el cartón en este dispositivo.");
      });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [slots, score, titles, editorials, keepStored, hydrated, year]);

  function replaceSlot(index: number, blob: Blob) {
    setSlots((current) => {
      const next = current.slice();
      const previous = next[index];
      if (previous) URL.revokeObjectURL(previous.url);
      next[index] = { blob, url: URL.createObjectURL(blob) };
      return next;
    });
    setKeepStored((current) => {
      const next = current.slice();
      next[index] = false;
      return next;
    });
    setNotice(null);
  }

  async function putFile(index: number, file: File) {
    try {
      const blob = await fileToCover(file);
      replaceSlot(index, blob);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se ha podido usar esa foto.");
    }
  }

  function openPicker(index: number) {
    setPicker(index);
  }

  function openGallery(index: number) {
    targetRef.current = index;
    const input = fileRef.current;
    if (!input) return;
    input.value = "";
    input.click();
  }

  async function applyAnilistWork(index: number, work: AnilistWork) {
    const response = await fetch(`/api/cover?url=${encodeURIComponent(work.coverUrl)}`);
    if (!response.ok) throw new Error("No se ha podido descargar la portada.");
    const downloaded = await response.blob();
    const file = new File([downloaded], "anilist.jpg", {
      type: downloaded.type || "image/jpeg",
    });
    const blob = await fileToCover(file);
    replaceSlot(index, blob);
    setTitles((current) => {
      const next = current.slice();
      next[index] = work.title;
      return next;
    });
  }

  function clearCell(index: number) {
    setSlots((current) => {
      const next = current.slice();
      const previous = next[index];
      if (previous) URL.revokeObjectURL(previous.url);
      next[index] = null;
      return next;
    });
    setKeepStored((current) => {
      const next = current.slice();
      next[index] = false;
      return next;
    });
  }

  function scrollToHits() {
    document.getElementById("aciertos")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToWishlist() {
    document.getElementById("deseos")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function shuffle() {
    const order = Array.from({ length: CELL_COUNT }, (_, index) => index);
    for (let index = order.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      const hold = order[index];
      order[index] = order[swap];
      order[swap] = hold;
    }
    setSlots((current) => order.map((index) => current[index]));
    setTitles((current) => order.map((index) => current[index] ?? ""));
    setEditorials((current) => order.map((index) => current[index] ?? ""));
    setOtherEditorial((current) => order.map((index) => current[index] ?? false));
    setKeepStored((current) => order.map((index) => current[index] ?? false));
  }

  function clearAll() {
    setSlots((current) => {
      current.forEach((slot) => {
        if (slot) URL.revokeObjectURL(slot.url);
      });
      return emptySlots();
    });
    setTitles(emptyTitles());
    setEditorials(emptyEditorials());
    setOtherEditorial(emptyFlags());
    setKeepStored(emptyFlags());
  }

  function chooseEditorial(index: number, choice: string) {
    if (choice === OTHER_EDITORIAL) {
      setOtherEditorial((current) => {
        const next = current.slice();
        next[index] = true;
        return next;
      });
      setEditorials((current) => {
        const next = current.slice();
        if (isPublisher(next[index] ?? "")) next[index] = "";
        return next;
      });
      return;
    }
    setOtherEditorial((current) => {
      const next = current.slice();
      next[index] = false;
      return next;
    });
    setEditorials((current) => {
      const next = current.slice();
      next[index] = choice;
      return next;
    });
  }

  async function exportCard() {
    const includeTitles = titles.some((title) => title.trim() !== "");
    flushSync(() => setExporting(true));
    const node = includeTitles ? layoutRef.current : sheetRef.current;
    if (!node) {
      setExporting(false);
      return;
    }
    setNotice(null);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      const covers = new Map<string, Blob>();
      slots.forEach((slot) => {
        if (slot) covers.set(slot.url, slot.blob);
      });
      await Promise.all(
        [...node.querySelectorAll("img")].map((image) =>
          image.decode().catch(() => undefined),
        ),
      );
      const { domToBlob } = await import("modern-screenshot");
      const blob = await domToBlob(node, {
        scale: 3,
        backgroundColor: includeTitles ? "#c2e3f2" : "#d4f2fb",
        fetchFn: async (url) => {
          const cover = covers.get(url);
          if (!cover) return false;
          return blobToDataUrl(await blobAsImage(cover));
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
      link.download = "bingo-barcelona.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setNotice("No se ha podido exportar el cartón. Prueba otra vez.");
    } finally {
      setExporting(false);
    }
  }

  const verdicts = scoreBoard(titles, editorials, edition.licenses, edition.rules);
  const shownScore = showAnswers ? String(verdicts.total) : score;

  return (
    <main className="bingo-page">
      <div className="bingo-column">
        <header className="intro">
          <h1>Bingo de licencias</h1>
          <p>Toca una casilla, busca la portada en AniList o elige una foto de tu galería.</p>
          <div className="year-switch" role="tablist" aria-label="Año del bingo">
            {EVENT_YEARS.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={item === year}
                className={item === year ? "year-switch-btn is-active" : "year-switch-btn"}
                onClick={() => setYear(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </header>

        <div className="toolbar">
          <div className="toolbar-jump">
            {edition.licenses.length > 0 || edition.quietPublishers.length > 0 ? (
              <Button type="button" className="tool-btn tool-btn-hits" onClick={scrollToHits}>
                Ver aciertos
              </Button>
            ) : null}
            {edition.licenses.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="tool-btn tool-btn-quiet"
                onClick={scrollToWishlist}
              >
                <Pencil />
                Lista de deseos
              </Button>
            ) : null}
          </div>
          <Button type="button" className="tool-btn tool-btn-primary" onClick={shuffle}>
            <Dices />
            Aleatorizar orden
          </Button>
          <Button
            type="button"
            className="tool-btn tool-btn-primary"
            onClick={exportCard}
            disabled={exporting}
          >
            <Download />
            {exporting ? "Exportando…" : "Exportar imagen"}
          </Button>
          <Button type="button" variant="outline" className="tool-btn tool-btn-quiet" onClick={clearAll}>
            <Trash2 />
            Vaciar bingo
          </Button>
        </div>

        <div className="answers-bar">
          <label className="answers-switch">
            <input
              type="checkbox"
              checked={showAnswers}
              onChange={(event) => setShowAnswers(event.target.checked)}
            />
            <span>Con respuestas</span>
          </label>
        </div>

        {notice ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}

        <div
          ref={layoutRef}
          className={
            exporting && titles.some((title) => title.trim() !== "")
              ? "board-layout is-exporting has-titles"
              : "board-layout"
          }
        >
        <div className="sheet-shadow">
          <article
            ref={sheetRef}
            className={exporting ? "sheet is-exporting" : "sheet"}
            aria-label="Cartón de bingo Barcelona"
          >
            <header className="sheet-header">
              <p className="bingo-word">BINGO</p>
              <p className="bingo-city">BARCELONA</p>
            </header>

            <div className="grid5">
              {slots.map((slot, index) => {
                const red = edition.rules.redCells.includes(index);
                const heart = edition.rules.heartCells.includes(index);
                const star = index === edition.rules.starCell;
                const filled = Boolean(slot);
                const editorial = red ? (editorials[index] ?? "") : "";
                const verdict = showAnswers ? verdicts.cells[index] : undefined;
                return (
                  <div
                    key={index}
                    className={[
                      "cell",
                      red ? "cell-red" : "",
                      verdict?.hit ? "cell-correct" : "",
                      dragIndex === index ? "cell-drop" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragIndex(index);
                    }}
                    onDragLeave={() => setDragIndex((current) => (current === index ? null : current))}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragIndex(null);
                      const file = event.dataTransfer.files?.[0];
                      if (file) void putFile(index, file);
                    }}
                  >
                    {slot ? (
                      // Blob URLs are local to this device; next/image cannot optimize them.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slot.url} alt="" draggable={false} />
                    ) : null}
                    <button
                      type="button"
                      className="cell-hit"
                      aria-label={
                        filled
                          ? `Cambiar portada. ${cellDescription(index)}`
                          : `Añadir portada. ${cellDescription(index)}`
                      }
                      onClick={() => openPicker(index)}
                    />
                    {editorial && filled ? (
                      <EditorialBand
                        key={`${index}-${editorial}`}
                        name={editorial}
                        correct={Boolean(verdict?.editorialHit)}
                      />
                    ) : null}
                    {heart ? <Heart className="mark" /> : null}
                    {star ? <Star className="mark" /> : null}
                    {!filled && !heart && !star ? (
                      <span className="add-hint" aria-hidden="true">
                        +
                      </span>
                    ) : null}
                    {filled ? (
                      <button
                        type="button"
                        className="cell-remove"
                        aria-label={`Quitar portada. ${cellDescription(index)}`}
                        onClick={() => clearCell(index)}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <footer className="legend">
              <div>
                <p className="legend-title">PUNTOS</p>
                <p>ROJA (x3 con ed.)</p>
                <p>LÍNEA (puntos x2)</p>
              </div>
              <div>
                <p className="legend-mark">
                  <Heart className="legend-icon" />
                  MILAGRITOS (2 puntos)
                </p>
                <p className="legend-mark">
                  <Star className="legend-icon star-icon" />
                  LIC. ESTRELLA (3 puntos)
                </p>
              </div>
              <p className="hash">#BINGObcn26</p>
              <label className="score-line">
                Puntuación:
                <input
                  value={shownScore}
                  readOnly={showAnswers}
                  onChange={(event) => {
                    if (!showAnswers) setScore(event.target.value);
                  }}
                  inputMode="decimal"
                  maxLength={12}
                  aria-label="Puntuación"
                />
              </label>
            </footer>
          </article>
        </div>

        <section className="titles" aria-label="Títulos de las obras">
          <header className="export-brand">
            <p className="bingo-word">BINGO</p>
            <p className="export-city">BARCELONA</p>
          </header>
          <h2>Títulos</h2>
          <ol>
            {titles.map((title, index) => {
              const red = edition.rules.redCells.includes(index);
              return (
              <li
                key={index}
                className={[
                  "title-row",
                  red ? "title-row-red" : "",
                  index > 0 && index % 5 === 0 ? "group-start" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="title-num">{index + 1}</span>
                <div className="title-field">
                  <input
                    className="title-input"
                    value={title}
                    maxLength={80}
                    autoComplete="off"
                    aria-label={`Título de la casilla ${index + 1}`}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTitles((current) => {
                        const next = current.slice();
                        next[index] = value;
                        return next;
                      });
                    }}
                  />
                  <span className="title-text">
                    {title.trim()}
                    {red && editorials[index]?.trim() ? (
                      <span className="editorial-export"> {editorials[index].trim()}</span>
                    ) : null}
                    {edition.rules.heartCells.includes(index) ? <Heart className="title-mark" /> : null}
                    {index === edition.rules.starCell ? <Star className="title-mark" /> : null}
                  </span>
                  {red ? (
                    <>
                      <select
                        className="editorial-input"
                        aria-label={`Editorial de la casilla ${index + 1}`}
                        value={
                          otherEditorial[index] ||
                          ((editorials[index] ?? "") !== "" && !isPublisher(editorials[index] ?? ""))
                            ? OTHER_EDITORIAL
                            : (editorials[index] ?? "")
                        }
                        onChange={(event) => chooseEditorial(index, event.target.value)}
                      >
                        <option value="">Editorial</option>
                        {PUBLISHERS.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                        <option value={OTHER_EDITORIAL}>Otra</option>
                      </select>
                      {otherEditorial[index] ||
                      ((editorials[index] ?? "") !== "" && !isPublisher(editorials[index] ?? "")) ? (
                        <input
                          className="editorial-input editorial-other"
                          value={editorials[index] ?? ""}
                          maxLength={60}
                          autoComplete="off"
                          aria-label={`Otra editorial de la casilla ${index + 1}`}
                          onChange={(event) => {
                            const value = event.target.value;
                            setEditorials((current) => {
                              const next = current.slice();
                              next[index] = value;
                              return next;
                            });
                          }}
                        />
                      ) : null}
                    </>
                  ) : null}
                </div>
              </li>
              );
            })}
          </ol>
          <footer className="export-legend">
            <div className="export-legend-side">
              <p>PUNTOS</p>
              <p>ROJA (x3 con ed.)</p>
              <p>LÍNEA (puntos x2)</p>
              <p className="export-hash">#BINGObcn26</p>
            </div>
            <div className="export-legend-side">
              <p className="legend-mark">
                <Heart className="legend-icon" />
                MILAGRITOS (2 puntos)
              </p>
              <p className="legend-mark">
                <Star className="legend-icon star-icon" />
                LIC. ESTRELLA (3 puntos)
              </p>
              <p className="export-score">Puntuación:{shownScore ? ` ${shownScore}` : ""}</p>
            </div>
          </footer>
        </section>
        </div>

        {previewUrl ? (
          <section className="preview" aria-label="Imagen exportada">
            <h2>Cartón exportado</h2>
            <p>En el móvil, mantén pulsada la imagen para guardarla en la galería.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Cartón de bingo exportado" />
            <a href={previewUrl} download="bingo-barcelona.png">
              Descargar PNG
            </a>
          </section>
        ) : null}

        <AccountFeed year={year} titles={titles} editorials={editorials} />
        <HitsGallery year={year} />
        <Wishlist year={year} />
        <div className="license-panel">
          <LicenseTreemap year={year} />
          <LicenseChart />
        </div>

        <div className="credits">
          <p className="credit">
            Web elaborada por{" "}
            <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
              @jerdieh
              <XLogo />
            </a>
          </p>
          <p className="credit">
            El Bingo Barcelona es una idea original de{" "}
            <a
              href="https://bsky.app/profile/ounomachi.eurosky.social"
              target="_blank"
              rel="noreferrer"
            >
              @ounomachi
              <BlueskyLogo />
            </a>
          </p>
          <p className="logo-copyright">
            El copyright de los logotipos pertenece a las respectivas editoriales.
          </p>
        </div>
      </div>

      {picker != null ? (
        <CellPicker
          cellNumber={picker + 1}
          onClose={() => setPicker(null)}
          onPickFile={() => openGallery(picker)}
          onPickWork={(work) => applyAnilistWork(picker, work)}
        />
      ) : null}

      {showTop ? (
        <button type="button" className="to-top" aria-label="Volver arriba" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <ArrowUp />
        </button>
      ) : null}

      <input
        ref={fileRef}
        className="file-input"
        type="file"
        accept="image/*"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const index = targetRef.current;
          if (file && index != null) void putFile(index, file);
        }}
      />
    </main>
  );
}
