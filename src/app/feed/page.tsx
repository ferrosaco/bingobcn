"use client";

import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account-session";
import { MangaSheet } from "@/components/manga-sheet";
import { QueuedCover } from "@/components/queued-cover";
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
    }
  | {
      feedKind: "hit";
      id: string;
      userId: string;
      username: string;
      year: number;
      title: string;
      updatedAt: string;
    };

type User = { id: string; username: string; displayName: string };

type CoverWork = { title: string; coverUrl: string | null; anilistId: number | null };

function titleKey(title: string) {
  return title.trim().toLocaleLowerCase("es");
}

async function fillFeedCovers(
  items: FeedItem[],
  setItems: (update: (current: FeedItem[]) => FeedItem[]) => void,
  setResolved: (update: (current: Record<string, true>) => Record<string, true>) => void,
) {
  const needed = new Map<number, string[]>();
  const seen = new Map<number, Set<string>>();
  const remember = (year: number, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    const keys = seen.get(year) ?? new Set<string>();
    const key = titleKey(clean);
    if (keys.has(key)) return;
    keys.add(key);
    seen.set(year, keys);
    needed.set(year, [...(needed.get(year) ?? []), clean]);
  };

  for (const item of items) {
    if (item.feedKind === "board") {
      item.titles.forEach((title, index) => {
        if (!item.covers?.[index] || item.anilistIds?.[index] == null) remember(item.year, title);
      });
    } else if (item.feedKind === "wishlist") {
      for (const wish of item.wishes ?? []) {
        if (!wish.coverUrl || wish.anilistId == null) remember(item.year, wish.title);
      }
    }
  }

  for (const [year, titles] of needed) {
    for (let index = 0; index < titles.length; index += 8) {
      const batch = titles.slice(index, index + 8);
      const response = await fetch("/api/covers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, titles: batch }),
      });
      if (!response.ok) {
        setResolved((current) => {
          const next = { ...current };
          for (const title of batch) next[`${year}:${titleKey(title)}`] = true;
          return next;
        });
        continue;
      }
      const data = (await response.json()) as { works?: CoverWork[] };
      const works = new Map((data.works ?? []).map((work) => [titleKey(work.title), work]));
      setResolved((current) => {
        const next = { ...current };
        for (const title of batch) next[`${year}:${titleKey(title)}`] = true;
        return next;
      });
      setItems((current) =>
        current.map((item) => {
          if (item.year !== year) return item;
          if (item.feedKind === "board") {
            const covers = item.titles.map((title, titleIndex) => works.get(titleKey(title))?.coverUrl ?? item.covers?.[titleIndex] ?? null);
            const anilistIds = item.titles.map(
              (title, titleIndex) => works.get(titleKey(title))?.anilistId ?? item.anilistIds?.[titleIndex] ?? null,
            );
            return { ...item, covers, anilistIds };
          }
          if (item.feedKind === "wishlist") {
            return {
              ...item,
              wishes: (item.wishes ?? []).map((wish) => {
                const work = works.get(titleKey(wish.title));
                if (!work) return wish;
                return {
                  ...wish,
                  coverUrl: wish.coverUrl ?? work.coverUrl,
                  anilistId: wish.anilistId ?? work.anilistId,
                };
              }),
            };
          }
          return item;
        }),
      );
    }
  }
}

function CoverBoard({
  year,
  titles,
  covers,
  anilistIds,
  resolved,
  onOpen,
}: {
  year: number;
  titles: string[];
  covers: (string | null)[];
  anilistIds: (number | null)[];
  resolved: Record<string, true>;
  onOpen: (title: string, anilistId: number | null) => void;
}) {
  return (
    <div className="feed-covers">
      {Array.from({ length: 25 }, (_, index) => {
        const cover = covers[index] ?? null;
        const title = titles[index]?.trim() ?? "";
        if (!title) return <span key={index} />;
        const pending = !cover && !resolved[`${year}:${titleKey(title)}`];
        return (
          <button
            key={index}
            type="button"
            className="feed-cover-button"
            onClick={() => onOpen(title, anilistIds[index] ?? null)}
          >
            {pending || cover ? <QueuedCover src={cover} alt={title} /> : <span />}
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
  year,
  wishes,
  expanded,
  resolved,
  onExpand,
  onOpen,
}: {
  year: number;
  wishes: WishCover[];
  expanded: boolean;
  resolved: Record<string, true>;
  onExpand: () => void;
  onOpen: (title: string, anilistId: number | null, editorial: string) => void;
}) {
  const overflow = wishes.length > 10 && !expanded;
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
            {wish.coverUrl || !resolved[`${year}:${titleKey(wish.title)}`] ? (
              <QueuedCover src={wish.coverUrl} alt={wish.title} />
            ) : (
              <span className="feed-wish-empty" />
            )}
          </button>
          <WishBand editorial={wish.editorial} />
        </article>
      ))}
      {blurred ? (
        <button type="button" className="feed-wish-card feed-wish-more" onClick={onExpand} aria-label={`Ver ${hidden} más`}>
          {blurred.coverUrl || !resolved[`${year}:${titleKey(blurred.title)}`] ? (
            <QueuedCover src={blurred.coverUrl} alt="" />
          ) : (
            <span className="feed-wish-empty" />
          )}
          <WishBand editorial={blurred.editorial} />
          <strong>+{hidden}</strong>
        </button>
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
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [openManga, setOpenManga] = useState<{
    title: string;
    anilistId: number | null;
    editorial?: string | null;
  } | null>(null);
  const [resolvedCovers, setResolvedCovers] = useState<Record<string, true>>({});

  const refresh = useCallback(
    async (nextScope = scope) => {
      setLoading(true);
      const response = await fetch(`/api/feed?scope=${nextScope}`);
      const data = (await response.json()) as { items?: FeedItem[]; following?: User[]; error?: string };
      if (response.status === 401) {
        openAccount(data.error ?? "Entra para ver los bingos de tus amigos.");
        setScope("all");
        setLoading(false);
        return;
      }
      if (!response.ok) {
        setNotice(data.error ?? "No se ha podido leer el feed.");
        setItems([]);
        setLoading(false);
        return;
      }
      setNotice(null);
      const nextItems = data.items ?? [];
      setItems(nextItems);
      setResolvedCovers({});
      setFollowing(data.following ?? []);
      setLoading(false);
      void fillFeedCovers(nextItems, setItems, setResolvedCovers);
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

  async function like(item: Extract<FeedItem, { feedKind: "board" | "wishlist" }>) {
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

  async function remove(item: Extract<FeedItem, { feedKind: "board" | "wishlist" }>) {
    if (!user) {
      openAccount("Entra para borrar tu publicación.");
      return;
    }
    if (!window.confirm("Se borrará esta publicación del feed.")) return;
    setNotice(null);
    const response = await fetch("/api/feed/post", {
      method: "DELETE",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedKind: item.feedKind, id: item.id }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount("Entra para borrar tu publicación.");
      return;
    }
    if (!response.ok) {
      setNotice(data.error ?? "No se ha podido borrar.");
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
              Amigos ({following.length})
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
                <span>@{item.username}</span>
                <Button type="button" variant="outline" onClick={() => void follow(item.username)}>
                  Añadir
                </Button>
              </div>
            ))}
          </div>
          {notice ? <p>{notice}</p> : null}
          {loading ? (
            <p className="feed-status">Cargando posts… Espera un momento.</p>
          ) : items.length === 0 ? (
            <p className="feed-status">Cargando posts… Espera un momento.</p>
          ) : (
            <ul className="feed-list">
              {items.map((item) => (
                <li className="feed-card" key={`${item.feedKind}-${item.id}`}>
                  <FeedHead username={item.username} updatedAt={item.updatedAt} />
                  {item.feedKind === "board" ? (
                    <CoverBoard
                      year={item.year}
                      titles={item.titles}
                      covers={item.covers ?? []}
                      anilistIds={item.anilistIds ?? []}
                      resolved={resolvedCovers}
                      onOpen={(title, anilistId) => setOpenManga({ title, anilistId })}
                    />
                  ) : item.feedKind === "hit" ? (
                    <p>Ha acertado {item.title}</p>
                  ) : (
                    <>
                      <p>{item.kind === "created" ? "Ha creado una lista de deseos" : "Ha añadido a su lista de deseos"}</p>
                      <WishGrid
                        year={item.year}
                        wishes={item.wishes ?? []}
                        expanded={Boolean(expanded[item.id])}
                        resolved={resolvedCovers}
                        onExpand={() => setExpanded((current) => ({ ...current, [item.id]: true }))}
                        onOpen={(title, anilistId, editorial) => setOpenManga({ title, anilistId, editorial })}
                      />
                    </>
                  )}
                  {item.feedKind === "board" || item.feedKind === "wishlist" ? (
                    user?.id !== item.userId ? (
                      <Button type="button" variant={item.liked ? "default" : "outline"} onClick={() => void like(item)}>
                        {item.liked ? "Te gusta" : "Me gusta"} · {item.likeCount}
                      </Button>
                    ) : (
                      <div className="feed-own-actions">
                        <p>{item.likeCount} likes</p>
                        <Button type="button" variant="outline" onClick={() => void remove(item)}>
                          Borrar
                        </Button>
                      </div>
                    )
                  ) : null}
                  {item.feedKind === "wishlist" && expanded[item.id] && (item.wishes?.length ?? 0) > 10 ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setExpanded((current) => ({ ...current, [item.id]: false }))}
                    >
                      Contraer
                    </Button>
                  ) : null}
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
