"use client";

import { useEffect, useState } from "react";

import { PublisherFavorites } from "@/components/publisher-favorites";
import type { EventYear } from "@/data/event-years";
import { publisherColor, publisherLogoInk } from "@/data/publishers";

type TopItem = {
  title: string;
  count: number;
  coverUrl: string | null;
  hit?: boolean;
  editorial?: string | null;
  logoUrl?: string | null;
};

type TopView = "requested" | "hits" | "lists";

type PublisherCount = {
  editorial: string;
  count: number;
  logoUrl?: string | null;
};

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

export function LicenseTop({ year }: { year: EventYear }) {
  const [view, setView] = useState<TopView>("requested");
  const [requested, setRequested] = useState<TopItem[]>([]);
  const [hits, setHits] = useState<TopItem[]>([]);
  const [lists, setLists] = useState<TopItem[]>([]);
  const [publishers, setPublishers] = useState<PublisherCount[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setExpanded(false);
    fetch(`/api/stats/top?year=${year}`)
      .then((response) => response.json())
      .then((data: { requested?: TopItem[]; hits?: TopItem[]; lists?: TopItem[]; publishers?: PublisherCount[] }) => {
        if (cancelled) return;
        setRequested(data.requested ?? []);
        setHits(data.hits ?? []);
        setLists(data.lists ?? []);
        setPublishers(data.publishers ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [year]);

  const items = view === "requested" ? requested : view === "hits" ? hits : lists;
  const visible = expanded ? items : items.slice(0, 10);
  const showLogo = (item: TopItem) =>
    Boolean(item.logoUrl && item.editorial && (view !== "requested" || item.hit));

  return (
    <>
    <section className="license-top" aria-label="Top 10">
      <h2>Top 10</h2>
      <div className="license-chart-actions">
        <button
          type="button"
          className="license-chart-action"
          aria-pressed={view === "requested"}
          onClick={() => {
            setView("requested");
            setExpanded(false);
          }}
        >
          Más pedidas
        </button>
        <button
          type="button"
          className="license-chart-action"
          aria-pressed={view === "hits"}
          onClick={() => {
            setView("hits");
            setExpanded(false);
          }}
        >
          Más acertadas
        </button>
        <button
          type="button"
          className="license-chart-action"
          aria-pressed={view === "lists"}
          onClick={() => {
            setView("lists");
            setExpanded(false);
          }}
        >
          En más listas
        </button>
      </div>
      {items.length === 0 ? (
        <p className="license-top-empty">Aún no hay información suficiente como para mostrar datos aquí.</p>
      ) : (
        <>
          <ol className="license-top-list">
            {visible.map((item) => (
              <li key={item.title}>
                {item.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverSrc(item.coverUrl)} alt="" />
                ) : (
                  <span className="license-top-cover" />
                )}
                <span className="license-top-title">
                  <span>{item.title}</span>
                  {showLogo(item) ? (
                    <span
                      className="license-top-publisher"
                      style={{ background: publisherColor(item.editorial ?? "") }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.logoUrl ?? ""}
                        alt={item.editorial ?? ""}
                        className={publisherLogoInk(item.editorial ?? "") === "black" ? "is-ink" : undefined}
                      />
                    </span>
                  ) : null}
                </span>
                <strong>{item.count}</strong>
              </li>
            ))}
          </ol>
          {items.length > 10 ? (
            <button type="button" className="license-chart-action" onClick={() => setExpanded((value) => !value)}>
              {expanded ? "Ver menos" : "ver todo"}
            </button>
          ) : null}
        </>
      )}
    </section>
    <PublisherFavorites items={publishers} />
    </>
  );
}
