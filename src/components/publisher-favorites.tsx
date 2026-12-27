"use client";

import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";
import { useI18n } from "@/i18n/language";

type PublisherCount = {
  editorial: string;
  count: number;
  logoUrl?: string | null;
};

export function PublisherFavorites({ items }: { items: PublisherCount[] }) {
  const { t } = useI18n();
  const peak = items.reduce((max, item) => Math.max(max, item.count), 0);
  return (
    <section className="license-top publisher-favorites" aria-label={t("stats.favorites")}>
      <h2>{t("stats.favorites")}</h2>
      <p className="hits-note">{t("stats.favoritesNote")}</p>
      {items.length === 0 ? (
        <p className="license-top-empty">{t("stats.notEnough")}</p>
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
