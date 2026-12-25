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
  id: number;
  idMal: number | null;
  siteUrl: string | null;
  title: string;
  romaji: string;
  english: string;
  native: string;
  format: string | null;
  status: string | null;
  description: string;
  startDate: string | null;
  endDate: string | null;
  chapters: number | null;
  volumes: number | null;
  countryOfOrigin: string | null;
  source: string | null;
  isLicensed: boolean | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  genres: string[];
  synonyms: string[];
  averageScore: number | null;
  meanScore: number | null;
  popularity: number | null;
  favourites: number | null;
  tags: { name: string; rank: number | null }[];
  staff: { role: string; name: string }[];
  relations: { relation: string; title: string; format: string | null }[];
  links: { site: string; url: string }[];
};

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function line(label: string, value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <p>
      <strong>{label}:</strong> {value}
    </p>
  );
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

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="manga-sheet">
        <DialogHeader>
          <DialogTitle>{manga?.title ?? title}</DialogTitle>
          <DialogDescription>{manga ? "Ficha de AniList" : "Cargando la ficha…"}</DialogDescription>
        </DialogHeader>
        {error ? <p>{error}</p> : null}
        {manga ? (
          <div className="manga-sheet-body">
            {manga.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverSrc(manga.coverUrl)} alt="" />
            ) : null}
            {line("Romaji", manga.romaji !== manga.title ? manga.romaji : null)}
            {line("Inglés", manga.english !== manga.title ? manga.english : null)}
            {line("Original", manga.native)}
            {line("Formato", manga.format)}
            {line("Estado", manga.status)}
            {line("Inicio", manga.startDate)}
            {line("Final", manga.endDate)}
            {line("Capítulos", manga.chapters)}
            {line("Tomos", manga.volumes)}
            {line("País", manga.countryOfOrigin)}
            {line("Origen", manga.source)}
            {line("Licenciado", manga.isLicensed == null ? null : manga.isLicensed ? "Sí" : "No")}
            {line("Nota media", manga.averageScore)}
            {line("Nota", manga.meanScore)}
            {line("Popularidad", manga.popularity)}
            {line("Favoritos", manga.favourites)}
            {line("AniList", manga.id)}
            {line("MyAnimeList", manga.idMal)}
            {manga.genres.length > 0 ? line("Géneros", manga.genres.join(", ")) : null}
            {manga.synonyms.length > 0 ? line("Otros títulos", manga.synonyms.join(", ")) : null}
            {manga.tags.length > 0
              ? line(
                  "Etiquetas",
                  manga.tags
                    .slice(0, 12)
                    .map((tag) => (tag.rank ? `${tag.name} (${tag.rank}%)` : tag.name))
                    .join(", "),
                )
              : null}
            {manga.staff.length > 0
              ? line("Autoría", manga.staff.map((person) => `${person.name}${person.role ? ` (${person.role})` : ""}`).join(", "))
              : null}
            {manga.relations.length > 0
              ? line(
                  "Relacionados",
                  manga.relations.map((item) => `${item.title}${item.relation ? ` (${item.relation})` : ""}`).join(", "),
                )
              : null}
            {manga.links.length > 0 ? (
              <p>
                <strong>Enlaces:</strong>{" "}
                {manga.links.map((link, index) => (
                  <span key={link.url}>
                    {index > 0 ? " · " : ""}
                    <a href={link.url} target="_blank" rel="noreferrer">
                      {link.site || link.url}
                    </a>
                  </span>
                ))}
              </p>
            ) : null}
            {manga.siteUrl ? (
              <p>
                <a href={manga.siteUrl} target="_blank" rel="noreferrer">
                  Ver en AniList
                </a>
              </p>
            ) : null}
            {manga.description ? <p className="manga-sheet-desc">{manga.description}</p> : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
