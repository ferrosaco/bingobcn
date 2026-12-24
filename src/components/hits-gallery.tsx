"use client";

import { useEffect, useState } from "react";

import { CoverFrame } from "@/components/cover-frame";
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
  const [open, setOpen] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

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
      <h2>Aciertos</h2>
      {announced === 0 && groups.length === 0 ? (
        <p className="hits-note">
          En el Manga Barcelona {year} todavía no se ha anunciado ninguna licencia.
        </p>
      ) : (
      <p className="hits-note">
        Comprueba aquí las licencias anunciadas durante el evento. En el Manga Barcelona {year} se han anunciado{" "}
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
                    {item.coverUrl ? (
                      <button
                        type="button"
                        className="hits-cover"
                        aria-label={`Ver ${item.title} en grande`}
                        onClick={() => setOpen({ src: coverSrc(item.coverUrl!), title: item.title })}
                      >
                        <CoverFrame src={coverSrc(item.coverUrl)} badge={item.coverBadge} />
                      </button>
                    ) : (
                      <span className="hits-missing" aria-hidden="true" />
                    )}
                    <p>{item.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
      {open ? (
        <div
          className="hits-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={open.title}
          onClick={() => setOpen(null)}
        >
          <button type="button" className="hits-lightbox-close" aria-label="Cerrar" onClick={() => setOpen(null)}>
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open.src} alt={open.title} onClick={(event) => event.stopPropagation()} />
        </div>
      ) : null}
    </section>
  );
}
