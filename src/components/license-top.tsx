"use client";

import { useEffect, useState } from "react";

import { MangaSheet } from "@/components/manga-sheet";
import { PublisherFavorites } from "@/components/publisher-favorites";
import { QueuedCover } from "@/components/queued-cover";
import type { EventYear } from "@/data/event-years";
import { useI18n } from "@/i18n/language";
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

async function fillTopCovers(
  year: EventYear,
  titles: string[],
  cancelled: () => boolean,
  setters: {
    setRequested: (update: (current: TopItem[]) => TopItem[]) => void;
    setHits: (update: (current: TopItem[]) => TopItem[]) => void;
    setLists: (update: (current: TopItem[]) => TopItem[]) => void;
    setResolved: (update: (current: Record<string, true>) => Record<string, true>) => void;
  },
) {
  const unique = [...new Set(titles.map((title) => title.trim()).filter(Boolean))];
  for (let index = 0; index < unique.length; index += 8) {
    if (cancelled()) return;
    const batch = unique.slice(index, index + 8);
    const response = await fetch("/api/covers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, titles: batch }),
    });
    if (cancelled()) return;
    if (!response.ok) {
      setters.setResolved((current) => {
        const next = { ...current };
        for (const title of batch) next[title.trim().toLocaleLowerCase("es")] = true;
        return next;
      });
      continue;
    }
    const data = (await response.json()) as { works?: { title: string; coverUrl: string | null }[] };
    const covers = new Map((data.works ?? []).map((work) => [work.title.trim().toLocaleLowerCase("es"), work.coverUrl]));
    setters.setResolved((current) => {
      const next = { ...current };
      for (const title of batch) next[title.trim().toLocaleLowerCase("es")] = true;
      return next;
    });
    const apply = (items: TopItem[]) =>
      items.map((item) => ({
        ...item,
        coverUrl: item.coverUrl ?? covers.get(item.title.trim().toLocaleLowerCase("es")) ?? null,
      }));
    setters.setRequested(apply);
    setters.setHits(apply);
    setters.setLists(apply);
  }
}

export function LicenseTop({ year }: { year: EventYear }) {
  const { t } = useI18n();
  const [view, setView] = useState<TopView>("requested");
  const [requested, setRequested] = useState<TopItem[]>([]);
  const [hits, setHits] = useState<TopItem[]>([]);
  const [lists, setLists] = useState<TopItem[]>([]);
  const [publishers, setPublishers] = useState<PublisherCount[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [resolved, setResolved] = useState<Record<string, true>>({});
  const [open, setOpen] = useState<{ title: string; editorial: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setExpanded(false);
    setResolved({});
    setOpen(null);
    fetch(`/api/stats/top?year=${year}`)
      .then((response) => response.json())
      .then((data: { requested?: TopItem[]; hits?: TopItem[]; lists?: TopItem[]; publishers?: PublisherCount[] }) => {
        if (cancelled) return;
        setRequested(data.requested ?? []);
        setHits(data.hits ?? []);
        setLists(data.lists ?? []);
        setPublishers(data.publishers ?? []);
        const missing = [...(data.requested ?? []), ...(data.hits ?? []), ...(data.lists ?? [])]
          .filter((item) => !item.coverUrl)
          .map((item) => item.title);
        void fillTopCovers(year, missing, () => cancelled, {
          setRequested,
          setHits,
          setLists,
          setResolved,
        });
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
    <PublisherFavorites items={publishers} />
    <section className="license-top" aria-label={t("stats.top")}>
      <h2>{t("stats.top")}</h2>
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
          {t("stats.mostWanted")}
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
          {t("stats.mostHit")}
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
          {t("stats.mostListed")}
        </button>
      </div>
      {items.length === 0 ? (
        <p className="license-top-empty">{t("stats.notEnough")}</p>
      ) : (
        <>
          <ol className="license-top-list">
            {visible.map((item) => (
              <li key={item.title}>
                <button
                  type="button"
                  className="license-top-row"
                  aria-label={t("hits.openSheet", { title: item.title })}
                  onClick={() => setOpen({ title: item.title, editorial: item.editorial ?? null })}
                >
                  {item.coverUrl || !resolved[item.title.trim().toLocaleLowerCase("es")] ? (
                    <QueuedCover src={item.coverUrl} alt="" />
                  ) : (
                    <span className="license-top-cover" />
                  )}
                  <span className="license-top-title">
                    <span>{item.title}</span>
                  </span>
                  <span className="license-top-meta">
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
                    <strong>{item.count}</strong>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {items.length > 10 ? (
            <button type="button" className="license-chart-action" onClick={() => setExpanded((value) => !value)}>
              {expanded ? t("stats.showLess") : t("stats.showAll")}
            </button>
          ) : null}
        </>
      )}
    </section>
    {open ? (
      <MangaSheet title={open.title} anilistId={null} editorial={open.editorial} onClose={() => setOpen(null)} />
    ) : null}
    </>
  );
}
