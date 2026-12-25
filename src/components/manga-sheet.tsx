"use client";

import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type MangaDetail = {
  title: string;
  romaji: string;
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
  if (status === "FINISHED") return "cerrada";
  if (status === "RELEASING") return "abierta";
  if (status === "NOT_YET_RELEASED") return "aún no publicada";
  if (status === "CANCELLED") return "cancelada";
  if (status === "HIATUS") return "en pausa";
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

function volumesLine(manga: MangaDetail): string | null {
  const state = statusWord(manga.status);
  if (manga.volumes && state) {
    return `${manga.volumes} ${manga.volumes === 1 ? "tomo" : "tomos"} (${state}).`;
  }
  if (manga.volumes) return `${manga.volumes} ${manga.volumes === 1 ? "tomo" : "tomos"}.`;
  if (state) return `Serie ${state}.`;
  return null;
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
  onClose,
}: {
  title: string;
  anilistId: number | null;
  onClose: () => void;
}) {
  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const query = anilistId ? `id=${anilistId}` : `title=${encodeURIComponent(title)}`;
    let cancelled = false;
    fetch(`/api/manga?${query}`)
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

  const heading = manga?.romaji || manga?.title || title;
  const original = manga?.native && manga.native !== heading ? manga.native : null;
  const facts = manga ? [volumesLine(manga), publicationLine(manga)].filter(Boolean) : [];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="manga-sheet">
        <DialogHeader>
          <DialogTitle className="manga-sheet-title">{heading}</DialogTitle>
          <DialogDescription>Ficha de AniList</DialogDescription>
        </DialogHeader>
        {error ? <p>{error}</p> : null}
        {!manga && !error ? <p className="manga-sheet-loading">Cargando la ficha…</p> : null}
        {manga ? (
          <div className="manga-sheet-body">
            {original ? <p className="manga-sheet-original">{original}</p> : null}
            {manga.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverSrc(manga.coverUrl)} alt="" />
            ) : null}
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
                <h3>Sinopsis</h3>
                <p className="manga-sheet-desc">{manga.description}</p>
              </section>
            ) : null}
            {facts.length > 0 ? (
              <div className="manga-sheet-facts">
                {facts.map((fact) => (
                  <p key={fact}>{fact}</p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
