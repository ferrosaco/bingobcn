"use client";

import { useEffect, useState } from "react";

import { licensesByPublisher, type LicenseAnswer } from "@/data/answers";
import { publisherLogo } from "@/data/publishers";
import { loadWishlist, saveWishlist } from "@/lib/storage";

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function wishKey(editorial: string, title: string): string {
  return `${editorial}\u0000${title}`;
}

export function Wishlist() {
  const groups = licensesByPublisher().filter((group) => !group.quiet && group.items.length > 0);
  const [selected, setSelected] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadWishlist()
      .then((ids) => {
        if (!cancelled) setSelected(ids);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveWishlist(selected).catch(() => undefined);
  }, [ready, selected]);

  if (groups.length === 0) return null;

  const chosen = new Set(selected);
  function toggle(key: string) {
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  const mosaic = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => chosen.has(wishKey(group.editorial, item.title))),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <section className="wishlist" id="deseos" aria-label="Lista de deseos">
      <h2>Lista de deseos</h2>
      <div className="wishlist-card">
        <button type="button" className="wishlist-add" onClick={() => setPicking((open) => !open)}>
          {picking ? "Listo" : "Añadir"}
        </button>
        {picking ? (
          <div className="wishlist-picker">
            {groups.map((group) => (
              <div key={group.editorial}>
                <p className="wishlist-picker-publisher">{group.editorial}</p>
                <ul>
                  {group.items.map((item) => (
                    <PickerRow
                      key={wishKey(group.editorial, item.title)}
                      item={item}
                      on={chosen.has(wishKey(group.editorial, item.title))}
                      onToggle={() => toggle(wishKey(group.editorial, item.title))}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
        {mosaic.length === 0 ? (
          <p className="wishlist-empty">Todavía no has añadido ningún título.</p>
        ) : (
          mosaic.map((group) => {
            const logo = publisherLogo(group.editorial);
            return (
              <article className="wishlist-group" key={group.editorial}>
                <header className="wishlist-band">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt={group.editorial} />
                  ) : (
                    <span>{group.editorial}</span>
                  )}
                </header>
                <ul className="wishlist-mosaic">
                  {group.items.map((item) => (
                    <li key={wishKey(group.editorial, item.title)}>
                      {item.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={coverSrc(item.coverUrl)} alt="" />
                      ) : (
                        <span className="hits-missing" />
                      )}
                      <p>{item.title}</p>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

function PickerRow({
  item,
  on,
  onToggle,
}: {
  item: LicenseAnswer;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button type="button" className={on ? "wishlist-row is-on" : "wishlist-row"} onClick={onToggle}>
        {item.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverSrc(item.coverUrl)} alt="" />
        ) : (
          <span />
        )}
        <span>{item.title}</span>
      </button>
    </li>
  );
}
