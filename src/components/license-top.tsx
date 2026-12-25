"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { EventYear } from "@/data/event-years";

type TopItem = { title: string; count: number; coverUrl: string | null };

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

export function LicenseTop({ year }: { year: EventYear }) {
  const [view, setView] = useState<"requested" | "hits">("requested");
  const [requested, setRequested] = useState<TopItem[]>([]);
  const [hits, setHits] = useState<TopItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/stats/top?year=${year}`)
      .then((response) => response.json())
      .then((data: { requested?: TopItem[]; hits?: TopItem[] }) => {
        if (cancelled) return;
        setRequested(data.requested ?? []);
        setHits(data.hits ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [year]);

  const items = view === "requested" ? requested : hits;

  return (
    <section className="license-top" aria-label="Top 10">
      <h2>Top 10</h2>
      <div className="account-actions">
        <Button type="button" variant={view === "requested" ? "default" : "outline"} onClick={() => setView("requested")}>
          Más pedidas
        </Button>
        <Button type="button" variant={view === "hits" ? "default" : "outline"} onClick={() => setView("hits")}>
          Más acertadas
        </Button>
      </div>
      {view === "hits" && hits.length === 0 ? (
        <p>No se puede mostrar esta información.</p>
      ) : items.length === 0 ? (
        <p>Todavía no hay licencias pedidas.</p>
      ) : (
        <ol className="license-top-list">
          {items.map((item) => (
            <li key={item.title}>
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverSrc(item.coverUrl)} alt="" />
              ) : (
                <span className="license-top-cover" />
              )}
              <span>{item.title}</span>
              <strong>{item.count}</strong>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
