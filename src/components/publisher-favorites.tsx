"use client";

import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";

type PublisherCount = {
  editorial: string;
  count: number;
  logoUrl?: string | null;
};

export function PublisherFavorites({ items }: { items: PublisherCount[] }) {
  const peak = items.reduce((max, item) => Math.max(max, item.count), 0);
  return (
    <section className="license-top publisher-favorites" aria-label="Editoriales favoritas">
      <h2>Editoriales favoritas</h2>
      <p className="hits-note">
        Todas las editoriales, ordenadas por cuántas veces aparecen sus obras en el conjunto de listas de deseos de este año.
      </p>
      {items.length === 0 ? (
        <p className="license-top-empty">Aún no hay información suficiente como para mostrar datos aquí.</p>
      ) : (
        <ul className="publisher-bars">
          {items.map((item) => {
            const logo = item.logoUrl ?? publisherLogo(item.editorial);
            const width = peak > 0 ? Math.max(8, Math.round((item.count / peak) * 100)) : 0;
            return (
              <li key={item.editorial}>
                <span
                  className="publisher-bars-logo"
                  style={{ background: publisherColor(item.editorial) }}
                >
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logo}
                      alt={item.editorial}
                      className={publisherLogoInk(item.editorial) === "black" ? "is-ink" : undefined}
                    />
                  ) : (
                    <span>{item.editorial}</span>
                  )}
                </span>
                <span className="publisher-bars-track">
                  <span
                    className="publisher-bars-fill"
                    style={{ width: `${width}%`, background: publisherColor(item.editorial) }}
                  />
                </span>
                <strong>{item.count}</strong>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
