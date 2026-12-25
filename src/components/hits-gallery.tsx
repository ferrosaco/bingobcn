"use client";

import { useState } from "react";

import { CoverFrame } from "@/components/cover-frame";
import { MangaSheet } from "@/components/manga-sheet";
import { NO_NEWS, licensesByPublisher } from "@/data/answers";
import { editionFor, type EventYear } from "@/data/event-years";
import { licensesInPastYear, type PastYear } from "@/data/license-history";
import { publisherLogo } from "@/data/publishers";

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

export function HitsGallery({ year }: { year: EventYear }) {
  const edition = editionFor(year);
  const groups = licensesByPublisher(edition.licenses, edition.quietPublishers);
  const [open, setOpen] = useState<{ title: string; editorial: string } | null>(null);

  const announced = groups.reduce((total, group) => total + group.items.length, 0);
  const previousYear = (year - 1) as PastYear | 2026;
  const previous =
    previousYear === 2026
      ? editionFor(2026).licenses.length
      : licensesInPastYear(previousYear);
  const delta = announced - previous;
  const gap = Math.abs(delta);

  return (
    <section className="hits" id="aciertos" aria-label="Aciertos">
      {announced === 0 && groups.length === 0 ? (
        <p className="hits-note">
          En el Manga Barcelona {year} todavía no se ha anunciado ninguna licencia.
        </p>
      ) : (
      <p className="hits-note">
        En el Manga Barcelona {year} se han anunciado{" "}
        <strong>{announced}</strong> {announced === 1 ? "licencia" : "licencias"}.{" "}
        {delta === 0 ? (
          "Eso son las mismas que el año pasado."
        ) : (
          <>
            Eso son <strong>{gap}</strong> {gap === 1 ? "licencia" : "licencias"} {delta > 0 ? "más" : "menos"} que el
            año pasado.
          </>
        )}
      </p>
      )}
      {groups.map((group) => {
        const logo = publisherLogo(group.editorial);
        return (
          <article className="hits-group" key={group.editorial}>
            <header className="hits-band">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={group.editorial} />
              ) : (
                <span>{group.editorial}</span>
              )}
              <p className="hits-count">{group.items.length}</p>
            </header>
            {group.quiet ? (
              <p className="hits-quiet">{NO_NEWS}</p>
            ) : (
              <ul className="hits-covers">
                {group.items.map((item) => (
                  <li key={`${group.editorial}-${item.title}`}>
                    <button
                      type="button"
                      className="hits-cover"
                      aria-label={`Ver ficha de ${item.title}`}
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
