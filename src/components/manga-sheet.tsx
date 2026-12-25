"use client";

import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";

type MangaDetail = {
  title: string;
  romaji: string;
  english: string;
  native: string;
  status: string | null;
  description: string;
  startDate: string | null;
  endDate: string | null;
  volumes: number | null;
  countryOfOrigin: string | null;
  coverUrl: string | null;
  genres: string[];
};

const GENRES: Record<string, string> = {
  Action: "Acción",
  Adventure: "Aventura",
  Comedy: "Comedia",
  Drama: "Drama",
  Ecchi: "Ecchi",
  Fantasy: "Fantasía",
  Horror: "Terror",
  "Mahou Shoujo": "Mahou shoujo",
  Mecha: "Mecha",
  Music: "Música",
  Mystery: "Misterio",
  Psychological: "Psicológico",
  Romance: "Romance",
  "Sci-Fi": "Ciencia ficción",
  "Slice of Life": "Vida cotidiana",
  Sports: "Deportes",
  Supernatural: "Sobrenatural",
  Thriller: "Thriller",
};

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function statusWord(status: string | null): string | null {
  if (status === "FINISHED") return "Cerrada";
  if (status === "RELEASING") return "Abierta";
  if (status === "NOT_YET_RELEASED") return "Aún no publicada";
  if (status === "CANCELLED") return "Cancelada";
  if (status === "HIATUS") return "En pausa";
  return null;
}

function countryName(code: string | null): string {
  if (code === "KR") return "Corea";
  if (code === "CN") return "China";
  if (code === "TW") return "Taiwán";
  return "Japón";
}

function formatDate(value: string | null): { text: string; day: boolean } | null {
  if (!value) return null;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!year) return null;
  if (month && day) {
    return {
      text: new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, month - 1, day)),
      ),
      day: true,
    };
  }
  if (month) {
    return {
      text: new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, month - 1, 1)),
      ),
      day: false,
    };
  }
  return { text: String(year), day: false };
}

function publicationLine(manga: MangaDetail): string | null {
  const start = formatDate(manga.startDate);
  const end = formatDate(manga.endDate);
  const place = countryName(manga.countryOfOrigin);
  if (start && end) return `Se publicó en ${place} del ${start.text} al ${end.text}`;
  if (start) return `Se publica en ${place} desde ${start.day ? "el " : ""}${start.text}`;
  return null;
}

export function MangaSheet({
  title,
  anilistId,
  editorial,
  onClose,
}: {
  title: string;
  anilistId: number | null;
  editorial?: string | null;
  onClose: () => void;
}) {
  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ v: "4" });
    if (anilistId) params.set("id", String(anilistId));
    if (title) params.set("title", title);
    let cancelled = false;
    fetch(`/api/manga?${params}`)
      .then(async (response) => {
        const data = (await response.json()) as { manga?: MangaDetail; error?: string };
        if (cancelled) return;
        if (!response.ok || !data.manga) {
          setError(data.error ?? "No se ha podido leer la ficha.");
          return;
        }
        setManga(data.manga);
      })
      .catch(() => {
        if (!cancelled) setError("No se ha podido leer la ficha.");
      });
    return () => {
      cancelled = true;
    };
  }, [anilistId, title]);

  const heading = title || manga?.english || manga?.title || manga?.romaji || "";
  const original =
    manga?.native && manga.native !== heading
      ? manga.native
      : manga?.romaji && manga.romaji !== heading
        ? manga.romaji
        : null;
  const state = manga ? statusWord(manga.status) : null;
  const published = manga ? publicationLine(manga) : null;
  const logo = editorial ? publisherLogo(editorial) : null;
  const ink = editorial ? publisherLogoInk(editorial) : "white";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="manga-sheet">
        <DialogHeader className="manga-sheet-header">
          <DialogTitle className="manga-sheet-title">{heading}</DialogTitle>
          {original ? <p className="manga-sheet-original">{original}</p> : null}
          <DialogDescription>Ficha cortesía de AniList</DialogDescription>
        </DialogHeader>
        {error ? <p>{error}</p> : null}
        {!manga && !error ? <p className="manga-sheet-loading">Cargando la ficha…</p> : null}
        {manga ? (
          <div className="manga-sheet-body">
            <div className="manga-sheet-hero">
              {manga.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverSrc(manga.coverUrl)} alt="" />
              ) : (
                <span className="manga-sheet-cover-empty" />
              )}
              <div className="manga-sheet-facts">
                {logo ? (
                  <span className="manga-sheet-publisher" style={{ background: publisherColor(editorial ?? "") }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo} alt={editorial ?? ""} className={ink === "black" ? "is-ink" : undefined} />
                  </span>
                ) : editorial ? (
                  <span className="manga-sheet-publisher" style={{ background: publisherColor(editorial) }}>
                    {editorial}
                  </span>
                ) : null}
                {manga.volumes ? (
                  <p className="manga-sheet-volumes">
                    <strong>{manga.volumes}</strong>
                    <span>{manga.volumes === 1 ? "tomo" : "tomos"}</span>
                  </p>
                ) : null}
                {state ? <p className="manga-sheet-state">{state}</p> : null}
                {published ? <p className="manga-sheet-dates">{published}</p> : null}
              </div>
            </div>
            {manga.genres.length > 0 ? (
              <section>
                <h3>Géneros</h3>
                <ul className="manga-sheet-genres">
                  {manga.genres.map((genre) => (
                    <li key={genre}>{GENRES[genre] ?? genre}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            {manga.description ? (
              <section>
                <h3>Sinopsis (inglés)</h3>
                <p className="manga-sheet-desc">{manga.description}</p>
              </section>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
