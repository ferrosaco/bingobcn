"use client";

import { useEffect, useState } from "react";

import { CoverFrame } from "@/components/cover-frame";
import { MangaSheet } from "@/components/manga-sheet";
import { licensesByPublisher } from "@/data/answers";
import { RichText, useI18n } from "@/i18n/language";
import { editionFor, type EventYear } from "@/data/event-years";
import { LICENSE_HISTORY, licensesInPastYear, type PastYear } from "@/data/license-history";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";

function publisherAnchor(editorial: string) {
  return editorial
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function previousPublisherCount(year: EventYear, editorial: string) {
  if (year === 2027) {
    return editionFor(2026).licenses.filter((item) => item.editorial === editorial).length;
  }
  const row = LICENSE_HISTORY.find((item) => item.editorial === editorial);
  return row?.counts[3] ?? 0;
}

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function scrollToPublisher(editorial: string) {
  document
    .getElementById(`editorial-${publisherAnchor(editorial)}`)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function HitsGallery({ year, focusEditorial }: { year: EventYear; focusEditorial?: string | null }) {
  const { t } = useI18n();
  const edition = editionFor(year);
  const groups = licensesByPublisher(edition.licenses, edition.quietPublishers);
  const [open, setOpen] = useState<{ title: string; editorial: string } | null>(null);

  useEffect(() => {
    if (!focusEditorial) return;
    scrollToPublisher(focusEditorial);
  }, [focusEditorial, year, groups.length]);

  const announced = groups.reduce((total, group) => total + group.items.length, 0);
  const announcedGroups = groups.filter((group) => group.items.length > 0);
  const previousYear = (year - 1) as PastYear | 2026;
  const previous =
    previousYear === 2026
      ? editionFor(2026).licenses.length
      : licensesInPastYear(previousYear);
  const delta = announced - previous;
  const gap = Math.abs(delta);

  return (
    <section className="hits" id="aciertos" aria-label={t("hits.title")}>
      {announced === 0 && groups.length === 0 ? (
        <p className="hits-note">{t("hits.empty", { year })}</p>
      ) : (
      <p className="hits-note">
        <RichText
          text={t(announced === 1 ? "hits.announcedOne" : "hits.announcedMany", { year, count: "{count}" })}
          slots={{ count: <strong>{announced}</strong> }}
        />{" "}
        {delta === 0 ? (
          t("hits.same")
        ) : (
          <RichText
            text={t(
              delta > 0
                ? gap === 1
                  ? "hits.moreOne"
                  : "hits.moreMany"
                : gap === 1
                  ? "hits.lessOne"
                  : "hits.lessMany",
              { count: "{count}" },
            )}
            slots={{ count: <strong>{gap}</strong> }}
          />
        )}
      </p>
      )}
      {announcedGroups.length > 0 ? (
        <div className="hits-logos" aria-label={t("hits.publishers")}>
          {announcedGroups.map((group) => {
            const logo = publisherLogo(group.editorial);
            const ink = publisherLogoInk(group.editorial);
            return (
              <button
                type="button"
                className={ink === "black" ? "hits-logo is-ink" : "hits-logo"}
                style={{ background: publisherColor(group.editorial) }}
                key={group.editorial}
                aria-label={t("hits.goTo", { editorial: group.editorial })}
                onClick={() => {
                  scrollToPublisher(group.editorial);
                }}
              >
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" className={ink === "black" ? "is-ink" : undefined} />
                ) : (
                  <span>{group.editorial}</span>
                )}
              </button>
            );
          })}
        </div>
      ) : null}
      {groups.map((group) => {
        const logo = publisherLogo(group.editorial);
        const previousCount = previousPublisherCount(year, group.editorial);
        const delta = group.items.length - previousCount;
        const ink = publisherLogoInk(group.editorial);
        return (
          <article className="hits-group" id={`editorial-${publisherAnchor(group.editorial)}`} key={group.editorial}>
            <header
              className={ink === "black" ? "hits-band is-ink" : "hits-band"}
              style={{ background: publisherColor(group.editorial) }}
            >
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={group.editorial} className={ink === "black" ? "is-ink" : undefined} />
              ) : (
                <span>{group.editorial}</span>
              )}
              <p className="hits-count">
                {group.items.length}
                {delta !== 0 ? (
                  <span className="hits-delta">
                    {delta > 0 ? "▲" : "▼"}
                    {Math.abs(delta)}
                  </span>
                ) : null}
              </p>
            </header>
            {group.quiet ? (
              <p className="hits-quiet">{t("hits.noNews")}</p>
            ) : (
              <ul className="hits-covers">
                {group.items.map((item) => (
                  <li key={`${group.editorial}-${item.title}`}>
                    <button
                      type="button"
                      className="hits-cover"
                      aria-label={t("hits.openSheet", { title: item.title })}
                      onClick={() => setOpen({ title: item.title, editorial: group.editorial })}
                    >
                      {item.coverUrl ? (
                        <CoverFrame src={coverSrc(item.coverUrl)} badge={item.coverBadge} />
                      ) : (
                        <span className="hits-missing" aria-hidden="true" />
                      )}
                      <p>{item.title}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
      {open ? (
        <MangaSheet title={open.title} anilistId={null} editorial={open.editorial} onClose={() => setOpen(null)} />
      ) : null}
    </section>
  );
}
