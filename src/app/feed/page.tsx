"use client";

import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account-session";
import { Button } from "@/components/ui/button";

type CoverSource = "anilist" | "custom" | null;

type FeedItem =
  | {
      feedKind: "board";
      id: string;
      userId: string;
      displayName: string;
      year: number;
      score: number;
      titles: string[];
      sources: CoverSource[];
      hits: string[];
      likeCount: number;
      liked: boolean;
    }
  | {
      feedKind: "wishlist";
      id: string;
      userId: string;
      displayName: string;
      year: number;
      kind: "created" | "added";
      title: string;
      likeCount: number;
      liked: boolean;
    };

type User = { id: string; username: string; displayName: string };

function MiniBoard({ titles, sources }: { titles: string[]; sources: CoverSource[] }) {
  return (
    <div className="mini-board" aria-hidden="true">
      {Array.from({ length: 25 }, (_, index) => {
        const source = sources[index] ?? (titles[index]?.trim() ? "anilist" : null);
        return <span key={index} className={source ? `mini-cell is-${source}` : "mini-cell"} />;
      })}
    </div>
  );
}

export default function FeedPage() {
  const { user, openAccount } = useAccount();
  const [scope, setScope] = useState<"all" | "friends">("all");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(
    async (nextScope = scope) => {
      const response = await fetch(`/api/feed?scope=${nextScope}`);
      const data = (await response.json()) as { items?: FeedItem[]; following?: User[]; error?: string };
      if (response.status === 401) {
        openAccount(data.error ?? "Entra para ver los bingos de tus amigos.");
        setScope("all");
        return;
      }
      if (!response.ok) {
        setNotice(data.error ?? "No se ha podido leer el feed.");
        setItems([]);
        return;
      }
      setNotice(null);
      setItems(data.items ?? []);
      setFollowing(data.following ?? []);
    },
    [openAccount, scope],
  );

  useEffect(() => {
    void refresh(scope);
  }, [refresh, scope, user?.id]);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setResults([]);
      return;
    }
    const timeout = window.setTimeout(() => {
      void fetch(`/api/users?q=${encodeURIComponent(clean)}`)
        .then((response) => response.json())
        .then((data: { users?: User[] }) => setResults(data.users ?? []))
        .catch(() => setResults([]));
    }, 200);
    return () => window.clearTimeout(timeout);
  }, [query]);

  async function follow(username: string) {
    if (!user) {
      openAccount("Entra para añadir a un amigo.");
      return;
    }
    setNotice(null);
    const response = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, follow: true }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount("Entra para añadir a un amigo.");
      return;
    }
    if (!response.ok) {
      setNotice(data.error ?? "No se ha podido añadir.");
      return;
    }
    setQuery("");
    setResults([]);
    await refresh();
  }

  async function like(item: FeedItem) {
    if (!user) {
      openAccount("Entra para dar like.");
      return;
    }
    const response = await fetch("/api/feed/like", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: item.feedKind === "board" ? "board" : "post",
        targetId: item.id,
        like: !item.liked,
      }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount("Entra para dar like.");
      return;
    }
    if (!response.ok) {
      setNotice(data.error ?? "No se ha podido dar like.");
      return;
    }
    await refresh();
  }

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Feed</h1>
          <p>Bingos y listas, sin filtrar por año. Las fotos propias no se comparten.</p>
        </header>
        <section className="feed-panel" aria-label="Feed">
          <div className="account-actions">
            <Button type="button" variant={scope === "all" ? "default" : "outline"} onClick={() => setScope("all")}>
              Todos
            </Button>
            <Button
              type="button"
              variant={scope === "friends" ? "default" : "outline"}
              onClick={() => {
                if (!user) {
                  openAccount("Entra para ver los bingos de tus amigos.");
                  return;
                }
                setScope("friends");
              }}
            >
              Amigos
            </Button>
          </div>
          <div className="account-form">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar amigos"
            />
            {results.map((item) => (
              <div className="friend-row" key={item.id}>
                <span>{item.displayName}</span>
                <Button type="button" variant="outline" onClick={() => void follow(item.username)}>
                  Añadir
                </Button>
              </div>
            ))}
            {following.length > 0 ? <p>Sigues a {following.map((item) => item.username).join(", ")}.</p> : null}
          </div>
          {notice ? <p>{notice}</p> : null}
          {items.length === 0 ? (
            <p>Todavía no hay nada publicado.</p>
          ) : (
            <ul className="feed-list">
              {items.map((item) => (
                <li className="feed-card" key={`${item.feedKind}-${item.id}`}>
                  {item.feedKind === "board" ? (
                    <>
                      <h3>
                        {item.displayName} · {item.year} · {item.score} puntos
                      </h3>
                      <p>{item.hits.length} aciertos</p>
                      <MiniBoard titles={item.titles} sources={item.sources ?? []} />
                      <ol className="feed-titles">
                        {item.titles.map((title, index) =>
                          title.trim() ? <li key={`${item.id}-${index}`}>{title}</li> : null,
                        )}
                      </ol>
                    </>
                  ) : (
                    <h3>
                      {item.displayName}{" "}
                      {item.kind === "created" ? "ha creado una lista de deseos" : "ha añadido a su lista de deseos"}
                      {item.title ? ` · ${item.title}` : ""}
                    </h3>
                  )}
                  {user?.id !== item.userId ? (
                    <Button type="button" variant={item.liked ? "default" : "outline"} onClick={() => void like(item)}>
                      {item.liked ? "Te gusta" : "Me gusta"} · {item.likeCount}
                    </Button>
                  ) : (
                    <p>{item.likeCount} likes</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
