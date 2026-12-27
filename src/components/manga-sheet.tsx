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
import { useI18n } from "@/i18n/language";
import { displayCoverUrl } from "@/lib/cover-url";
import type { MessageKey } from "@/i18n/translate";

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
  demographic: string | null;
  love: string | null;
};

const GENRES: Record<string, MessageKey> = {
  Action: "genre.action",
  Adventure: "genre.adventure",
  Comedy: "genre.comedy",
  Drama: "genre.drama",
  Ecchi: "genre.ecchi",
  Fantasy: "genre.fantasy",
  Horror: "genre.horror",
  "Mahou Shoujo": "genre.mahou",
  Mecha: "genre.mecha",
  Music: "genre.music",
  Mystery: "genre.mystery",
  Psychological: "genre.psychological",
  Romance: "genre.romance",
  "Sci-Fi": "genre.scifi",
  "Slice of Life": "genre.slice",
  Sports: "genre.sports",
  Supernatural: "genre.supernatural",
  Thriller: "genre.thriller",
};

function coverSrc(url: string): string {
  return displayCoverUrl(url, "large");
}

function statusWord(status: string | null, t: (key: MessageKey) => string): string | null {
  if (status === "FINISHED") return t("sheet.finished");
  if (status === "RELEASING") return t("sheet.releasing");
  if (status === "NOT_YET_RELEASED") return t("sheet.notYet");
  if (status === "CANCELLED") return t("sheet.cancelled");
  if (status === "HIATUS") return t("sheet.hiatus");
  return null;
}

function countryName(code: string | null, t: (key: MessageKey) => string): string {
  if (code === "KR") return t("sheet.korea");
  if (code === "CN") return t("sheet.china");
  if (code === "TW") return t("sheet.taiwan");
  return t("sheet.japan");
}

function formatDate(value: string | null, lang: string): { text: string; day: boolean } | null {
  if (!value) return null;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!year) return null;
  if (month && day) {
    return {
      text: new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, month - 1, day)),
      ),
      day: true,
    };
  }
  if (month) {
    return {
      text: new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, month - 1, 1)),
      ),
      day: false,
    };
  }
  return { text: String(year), day: false };
}

function publicationLine(
  manga: MangaDetail,
  t: (key: MessageKey, vars?: Record<string, string | number>) => string,
  lang: string,
): string | null {
  const start = formatDate(manga.startDate, lang);
  const end = formatDate(manga.endDate, lang);
  const place = countryName(manga.countryOfOrigin, t);
  if (start && end) return t("sheet.publishedRange", { place, start: start.text, end: end.text });
  if (start) {
    return t(start.day ? "sheet.publishedSinceDay" : "sheet.publishedSince", { place, start: start.text });
  }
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
  const { t, te, lang } = useI18n();
  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ v: "7" });
    if (anilistId) params.set("id", String(anilistId));
    if (title) params.set("title", title);
    let cancelled = false;
    fetch(`/api/manga?${params}`)
      .then(async (response) => {
        const data = (await response.json()) as { manga?: MangaDetail; error?: string };
        if (cancelled) return;
        if (!response.ok || !data.manga) {
          setError(data.error ? te(data.error) : t("sheet.loadFailed"));
          return;
        }
        setManga(data.manga);
      })
      .catch(() => {
        if (!cancelled) setError(t("sheet.loadFailed"));
      });
    return () => {
      cancelled = true;
    };
  }, [anilistId, t, te, title]);

  const heading = title || manga?.english || manga?.title || manga?.romaji || "";
  const original =
    manga?.native && manga.native !== heading
      ? manga.native
      : manga?.romaji && manga.romaji !== heading
        ? manga.romaji
        : null;
  const state = manga ? statusWord(manga.status, t) : null;
  const published = manga ? publicationLine(manga, t, lang) : null;
  const logo = editorial ? publisherLogo(editorial) : null;
  const ink = editorial ? publisherLogoInk(editorial) : "white";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="manga-sheet">
        <DialogHeader className="manga-sheet-header">
          <DialogTitle className="manga-sheet-title">{heading}</DialogTitle>
          {original ? <p className="manga-sheet-original">{original}</p> : null}
          <DialogDescription>{t("sheet.credit")}</DialogDescription>
        </DialogHeader>
        {error ? <p>{error}</p> : null}
        {!manga && !error ? <p className="manga-sheet-loading">{t("sheet.loading")}</p> : null}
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
                    <span>{manga.volumes === 1 ? t("sheet.volumeOne") : t("sheet.volumeMany")}</span>
                  </p>
                ) : null}
                {manga.demographic || manga.love || state ? (
                  <p className="manga-sheet-state">
                    {[manga.demographic, manga.love, state].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
                {published ? <p className="manga-sheet-dates">{published}</p> : null}
              </div>
            </div>
            {manga.genres.length > 0 ? (
              <section>
                <h3>{t("sheet.genres")}</h3>
                <ul className="manga-sheet-genres">
                  {manga.genres.map((genre) => (
                    <li key={genre}>{GENRES[genre] ? t(GENRES[genre]) : genre}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            {manga.description ? (
              <section>
                <h3>{t("sheet.synopsis")}</h3>
                <p className="manga-sheet-desc">{manga.description}</p>
              </section>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
