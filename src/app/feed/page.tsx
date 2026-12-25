"use client";

import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account-session";
import { MangaSheet } from "@/components/manga-sheet";
import { Button } from "@/components/ui/button";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";
import { relativeTime } from "@/lib/relative-time";

type CoverSource = "anilist" | "custom" | null;

type WishCover = { title: string; editorial: string; coverUrl: string | null; anilistId?: number | null };

type FeedItem =
  | {
      feedKind: "board";
      id: string;
      userId: string;
      username: string;
      year: number;
      titles: string[];
      sources: CoverSource[];
      covers?: (string | null)[];
      anilistIds?: (number | null)[];
      updatedAt: string;
      likeCount: number;
      liked: boolean;
    }
  | {
      feedKind: "wishlist";
      id: string;
      userId: string;
      username: string;
      year: number;
      kind: "created" | "added";
      title: string;
      wishes?: WishCover[];
      updatedAt: string;
      likeCount: number;
      liked: boolean;
    };

type User = { id: string; username: string; displayName: string };

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

function CoverBoard({
  titles,
  covers,
  anilistIds,
  onOpen,
}: {
  titles: string[];
  covers: (string | null)[];
  anilistIds: (number | null)[];
  onOpen: (title: string, anilistId: number | null) => void;
}) {
  return (
    <div className="feed-covers">
      {Array.from({ length: 25 }, (_, index) => {
        const cover = covers[index];
        const title = titles[index]?.trim() ?? "";
        const src = cover ? coverSrc(cover) : null;
        if (!src) return <span key={index} />;
        return (
          <button
            key={index}
            type="button"
            className="feed-cover-button"
            onClick={() => onOpen(title, anilistIds[index] ?? null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={title} />
          </button>
        );
      })}
    </div>
  );
}

function WishBand({ editorial }: { editorial: string }) {
  const logo = editorial ? publisherLogo(editorial) : null;
  const ink = publisherLogoInk(editorial);
  return (
    <header className="feed-wish-band" style={{ background: publisherColor(editorial) }}>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={editorial} className={ink === "black" ? "is-ink" : undefined} />
      ) : (
        <span>{editorial}</span>
      )}
    </header>
  );
}

function WishGrid({
  wishes,
  onOpen,
}: {
  wishes: WishCover[];
  onOpen: (title: string, anilistId: number | null, editorial: string) => void;
}) {
  const overflow = wishes.length > 10;
  const visible = overflow ? wishes.slice(0, 9) : wishes;
  const hidden = overflow ? wishes.length - 10 : 0;
  const blurred = overflow ? wishes[9] : null;
  return (
    <div className="feed-wish-grid">
      {visible.map((wish) => (
        <article className="feed-wish-card" key={`${wish.editorial}-${wish.title}`}>
          <button
            type="button"
            className="feed-cover-button"
            onClick={() => onOpen(wish.title, wish.anilistId ?? null, wish.editorial)}
          >
            {wish.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverSrc(wish.coverUrl)} alt={wish.title} />
            ) : (
              <span className="feed-wish-empty" />
            )}
          </button>
          <WishBand editorial={wish.editorial} />
        </article>
      ))}
      {blurred ? (
        <article className="feed-wish-card feed-wish-more">
          {blurred.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverSrc(blurred.coverUrl)} alt="" />
          ) : (
            <span className="feed-wish-empty" />
          )}
          <WishBand editorial={blurred.editorial} />
          <strong>+{hidden}</strong>
        </article>
      ) : null}
    </div>
  );
}

function FeedHead({ username, updatedAt }: { username: string; updatedAt: string }) {
  return (
    <div className="feed-card-head">
      <strong>@{username}</strong>
      <time dateTime={updatedAt}>{relativeTime(updatedAt)}</time>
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
  const [openManga, setOpenManga] = useState<{
    title: string;
    anilistId: number | null;
    editorial?: string | null;
  } | null>(null);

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
    setNotice(null);
    const response = await fetch("/api/feed/like", {
      method: "POST",
      credentials: "same-origin",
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
                  <FeedHead username={item.username} updatedAt={item.updatedAt} />
                  {item.feedKind === "board" ? (
                    <CoverBoard
                      titles={item.titles}
                      covers={item.covers ?? []}
                      anilistIds={item.anilistIds ?? []}
                      onOpen={(title, anilistId) => setOpenManga({ title, anilistId })}
                    />
                  ) : (
                    <>
                      <p>{item.kind === "created" ? "Ha creado una lista de deseos" : "Ha añadido a su lista de deseos"}</p>
                      <WishGrid
                        wishes={item.wishes ?? []}
                        onOpen={(title, anilistId, editorial) => setOpenManga({ title, anilistId, editorial })}
                      />
                    </>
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
      {openManga ? (
        <MangaSheet
          title={openManga.title}
          anilistId={openManga.anilistId}
          editorial={openManga.editorial}
          onClose={() => setOpenManga(null)}
        />
      ) : null}
    </main>
  );
}
