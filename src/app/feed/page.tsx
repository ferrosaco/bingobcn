"use client";

import { Check } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useAccount } from "@/components/account-session";
import { RichText, useI18n } from "@/i18n/language";
import { MangaSheet } from "@/components/manga-sheet";
import { QueuedCover } from "@/components/queued-cover";
import { UsernameLabel } from "@/components/username-label";
import { Button } from "@/components/ui/button";
import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";
import { isAnimeCoverUrl } from "@/lib/anilist";
import { relativeTime } from "@/lib/relative-time";

type WishCover = {
  title: string;
  editorial: string;
  coverUrl: string | null;
  anilistId?: number | null;
  boardCount?: number;
};

type FeedItem =
  | {
      feedKind: "board";
      id: string;
      userId: string;
      username: string;
      year: number;
      titles: string[];
      editorials?: string[];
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
      feedKind: "announce";
      id: string;
      year: number;
      editorial: string;
      logoUrl: string | null;
      updatedAt: string;
      wishes: WishCover[];
    }
  | {
      feedKind: "friend-hit";
      id: string;
      userId: string;
      username: string;
      year: number;
      editorial: string;
      updatedAt: string;
      wishes: WishCover[];
    };

type User = { id: string; username: string; displayName: string };

type CoverWork = { title: string; coverUrl: string | null; anilistId: number | null };

function titleKey(title: string) {
  return title.trim().toLocaleLowerCase("es");
}

function subscribeWideLayout(onStoreChange: () => void) {
  const media = window.matchMedia("(min-width: 960px)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function useWideLayout() {
  return useSyncExternalStore(
    subscribeWideLayout,
    () => window.matchMedia("(min-width: 960px)").matches,
    () => false,
  );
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
        if (!item.covers?.[index] || isAnimeCoverUrl(item.covers[index])) remember(item.year, title);
      });
    } else if (item.feedKind === "wishlist" || item.feedKind === "announce" || item.feedKind === "friend-hit") {
      for (const wish of item.wishes ?? []) {
        if (!wish.coverUrl || isAnimeCoverUrl(wish.coverUrl)) remember(item.year, wish.title);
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
            const covers = item.titles.map((title, titleIndex) => {
              const current = item.covers?.[titleIndex];
              if (current && !isAnimeCoverUrl(current)) return current;
              return works.get(titleKey(title))?.coverUrl ?? null;
            });
            const anilistIds = item.titles.map(
              (title, titleIndex) => item.anilistIds?.[titleIndex] ?? works.get(titleKey(title))?.anilistId ?? null,
            );
            return { ...item, covers, anilistIds };
          }
          if (item.feedKind === "wishlist" || item.feedKind === "announce" || item.feedKind === "friend-hit") {
            return {
              ...item,
              wishes: (item.wishes ?? []).map((wish) => {
                const work = works.get(titleKey(wish.title));
                if (!work) return wish;
                return {
                  ...wish,
                  coverUrl: wish.coverUrl && !isAnimeCoverUrl(wish.coverUrl) ? wish.coverUrl : work.coverUrl,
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
  editorials,
  covers,
  anilistIds,
  resolved,
  onOpen,
}: {
  year: number;
  titles: string[];
  editorials: string[];
  covers: (string | null)[];
  anilistIds: (number | null)[];
  resolved: Record<string, true>;
  onOpen: (title: string, anilistId: number | null, editorial?: string) => void;
}) {
  return (
    <div className="feed-board">
      <div className="feed-covers">
        {Array.from({ length: 25 }, (_, index) => {
          const cover = covers[index] ?? null;
          const title = titles[index]?.trim() ?? "";
          if (!title) return <span key={index} />;
          const pending = !cover && !resolved[`${year}:${titleKey(title)}`];
          const editorial = editorials[index]?.trim() ?? "";
          return (
            <button
              key={index}
              type="button"
              className="feed-cover-button"
              onClick={() => onOpen(title, anilistIds[index] ?? null, editorial || undefined)}
            >
              {pending || cover ? <QueuedCover src={cover} alt={title} /> : <span />}
              {editorial ? <WishBand editorial={editorial} overlay /> : null}
            </button>
          );
        })}
      </div>
      <ol className="feed-board-titles">
        {Array.from({ length: 25 }, (_, index) => {
          const title = titles[index]?.trim() ?? "";
          const editorial = editorials[index]?.trim() ?? "";
          return (
            <li key={index}>
              <span className="feed-board-num">{index + 1}</span>
              {title ? (
                <button
                  type="button"
                  className="feed-board-title"
                  onClick={() => onOpen(title, anilistIds[index] ?? null, editorial || undefined)}
                >
                  {title}
                  {editorial ? <span className="feed-board-editorial"> {editorial}</span> : null}
                </button>
              ) : (
                <span className="feed-board-title is-empty" />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function WishBand({ editorial, overlay = false }: { editorial: string; overlay?: boolean }) {
  const logo = editorial ? publisherLogo(editorial) : null;
  const ink = publisherLogoInk(editorial);
  return (
    <header className={overlay ? "feed-wish-band is-overlay" : "feed-wish-band"} style={{ background: publisherColor(editorial) }}>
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
  const { t } = useI18n();
  const ordered = [...wishes].sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }));
  const overflow = ordered.length > 10 && !expanded;
  const visible = overflow ? ordered.slice(0, 9) : ordered;
  const hidden = overflow ? ordered.length - 10 : 0;
  const blurred = overflow ? ordered[9] : null;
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
        <button type="button" className="feed-wish-card feed-wish-more" onClick={onExpand} aria-label={t("feed.seeMore", { count: hidden })}>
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
  const { lang } = useI18n();
  return (
    <div className="feed-card-head">
      <strong>
        <UsernameLabel username={username} link />
      </strong>
      {updatedAt ? <time dateTime={updatedAt}>{relativeTime(updatedAt, lang)}</time> : null}
    </div>
  );
}

function CoverRow({
  year,
  wishes,
  resolved,
  banner,
  expanded,
  limit,
  onExpand,
  onOpen,
}: {
  year: number;
  wishes: WishCover[];
  resolved: Record<string, true>;
  banner: "none" | "count";
  expanded: boolean;
  limit: number;
  onExpand: () => void;
  onOpen: (title: string, anilistId: number | null, editorial: string) => void;
}) {
  const { t } = useI18n();
  const overflow = wishes.length > limit && !expanded;
  const visible = overflow ? wishes.slice(0, limit - 1) : wishes;
  const hidden = overflow ? wishes.length - limit : 0;
  const blurred = overflow ? wishes[limit - 1] : null;
  const cover = (wish: WishCover, alt: string) =>
    wish.coverUrl || !resolved[`${year}:${titleKey(wish.title)}`] ? (
      <QueuedCover src={wish.coverUrl} alt={alt} />
    ) : (
      <span className="feed-wish-empty" />
    );
  const badge = (wish: WishCover) =>
    banner === "count" && (wish.boardCount ?? 0) >= 1 ? (
      <span className="feed-hit-count">
        <Check aria-hidden="true" />
        {wish.boardCount}
      </span>
    ) : null;

  return (
    <div className={banner === "count" ? "feed-wish-grid feed-cover-row has-count" : "feed-wish-grid feed-cover-row"}>
      {visible.map((wish) => (
        <article className="feed-wish-card" key={`${wish.editorial}-${wish.title}`}>
          <button
            type="button"
            className="feed-cover-button"
            onClick={() => onOpen(wish.title, wish.anilistId ?? null, wish.editorial)}
          >
            {cover(wish, wish.title)}
            {badge(wish)}
          </button>
        </article>
      ))}
      {blurred ? (
        <button type="button" className="feed-wish-card feed-wish-more" onClick={onExpand} aria-label={t("feed.seeMore", { count: hidden })}>
          {cover(blurred, "")}
          {badge(blurred)}
          <strong>+{hidden}</strong>
        </button>
      ) : null}
    </div>
  );
}

export default function FeedPage() {
  const { user, openAccount } = useAccount();
  const { t, te, lang } = useI18n();
  const i18nRef = useRef({ t, te });
  i18nRef.current = { t, te };
  const wideLayout = useWideLayout();
  const coverRowLimit = wideLayout ? 10 : 5;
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
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const likedRef = useRef<Set<string>>(new Set());
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);

  const applyLikes = useCallback((list: FeedItem[]) => {
    return list.map((item) => {
      if (item.feedKind !== "board" && item.feedKind !== "wishlist") return item;
      const key = `${item.feedKind === "board" ? "board" : "post"}:${item.id}`;
      return { ...item, liked: likedRef.current.has(key) };
    });
  }, []);

  const loadLikes = useCallback(async () => {
    if (!user) {
      likedRef.current = new Set();
      return;
    }
    try {
      const response = await fetch("/api/feed/likes", { cache: "no-store" });
      const data = (await response.json()) as { likes?: { targetType: "board" | "post"; targetId: string }[] };
      likedRef.current = new Set((data.likes ?? []).map((like) => `${like.targetType}:${like.targetId}`));
    } catch {
      likedRef.current = new Set();
    }
  }, [user]);

  const refresh = useCallback(
    async (nextScope = scope) => {
      setLoading(true);
      setNextOffset(null);
      const response = await fetch(`/api/feed?scope=${nextScope}&offset=0&limit=20`, {
        cache: nextScope === "friends" ? "no-store" : "default",
      });
      const data = (await response.json()) as { items?: FeedItem[]; nextOffset?: number | null; error?: string };
      if (response.status === 401) {
        openAccount(data.error ? i18nRef.current.te(data.error) : i18nRef.current.t("feed.signInFriends"));
        setScope("all");
        setLoading(false);
        return;
      }
      if (!response.ok) {
        setNotice(data.error ? i18nRef.current.te(data.error) : i18nRef.current.t("feed.loadFailed"));
        setItems([]);
        setLoading(false);
        return;
      }
      setNotice(null);
      await loadLikes();
      const nextItems = applyLikes(data.items ?? []);
      setItems(nextItems);
      setNextOffset(data.nextOffset ?? null);
      setResolvedCovers({});
      setLoading(false);
      void fillFeedCovers(nextItems, setItems, setResolvedCovers);
    },
    [applyLikes, loadLikes, openAccount, scope],
  );

  const loadMore = useCallback(async () => {
    if (nextOffset == null || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const response = await fetch(`/api/feed?scope=${scope}&offset=${nextOffset}&limit=20`, {
        cache: scope === "friends" ? "no-store" : "default",
      });
      const data = (await response.json()) as { items?: FeedItem[]; nextOffset?: number | null; error?: string };
      if (!response.ok) {
        setNotice(data.error ? i18nRef.current.te(data.error) : i18nRef.current.t("feed.loadFailed"));
        return;
      }
      const incoming = applyLikes(data.items ?? []);
      setItems((current) => {
        const seen = new Set(current.map((item) => `${item.feedKind}-${item.id}`));
        return [...current, ...incoming.filter((item) => !seen.has(`${item.feedKind}-${item.id}`))];
      });
      setNextOffset(data.nextOffset ?? null);
      void fillFeedCovers(incoming, setItems, setResolvedCovers);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [applyLikes, nextOffset, scope]);

  useEffect(() => {
    void refresh(scope);
  }, [refresh, scope, user?.id]);

  useEffect(() => {
    if (!user) {
      setFollowing([]);
      return;
    }
    void fetch("/api/feed/friends", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { following?: User[] }) => setFollowing(data.following ?? []))
      .catch(() => setFollowing([]));
  }, [user]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || nextOffset == null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, nextOffset, items.length]);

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

  async function follow(username: string, nextFollow: boolean) {
    if (!user) {
      openAccount(nextFollow ? t("feed.signInAdd") : t("feed.signInRemove"));
      return;
    }
    setNotice(null);
    const response = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, follow: nextFollow }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount(nextFollow ? t("feed.signInAdd") : t("feed.signInRemove"));
      return;
    }
    if (!response.ok) {
      setNotice(data.error ? te(data.error) : nextFollow ? t("feed.addFailed") : t("feed.removeFailed"));
      return;
    }
    setQuery("");
    setResults([]);
    setFollowing((current) => {
      if (nextFollow) {
        if (current.some((friend) => friend.username === username)) return current;
        const found = results.find((item) => item.username === username);
        return found ? [...current, found] : current;
      }
      return current.filter((friend) => friend.username !== username);
    });
    if (scope === "friends") await refresh("friends");
  }

  async function like(item: Extract<FeedItem, { feedKind: "board" | "wishlist" }>) {
    if (!user) {
      openAccount(t("feed.signInLike"));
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
      openAccount(t("feed.signInLike"));
      return;
    }
    if (!response.ok) {
      setNotice(data.error ? te(data.error) : t("feed.likeFailed"));
      return;
    }
    const liked = !item.liked;
    const key = `${item.feedKind === "board" ? "board" : "post"}:${item.id}`;
    if (liked) likedRef.current.add(key);
    else likedRef.current.delete(key);
    setItems((current) =>
      current.map((entry) => {
        if (entry.feedKind !== item.feedKind || entry.id !== item.id) return entry;
        if (entry.feedKind !== "board" && entry.feedKind !== "wishlist") return entry;
        return {
          ...entry,
          liked,
          likeCount: Math.max(0, entry.likeCount + (liked ? 1 : -1)),
        };
      }),
    );
  }

  async function remove(item: Extract<FeedItem, { feedKind: "board" | "wishlist" }>) {
    if (!user) {
      openAccount(t("feed.signInDelete"));
      return;
    }
    if (!window.confirm(t("feed.confirmDelete"))) return;
    setNotice(null);
    const response = await fetch("/api/feed/post", {
      method: "DELETE",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedKind: item.feedKind, id: item.id }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount(t("feed.signInDelete"));
      return;
    }
    if (!response.ok) {
      setNotice(data.error ? te(data.error) : t("account.deleteFailed"));
      return;
    }
    setItems((current) => current.filter((entry) => !(entry.feedKind === item.feedKind && entry.id === item.id)));
  }

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>{t("feed.title")}</h1>
        </header>
        <section className="feed-panel" aria-label={t("feed.title")}>
          <div className="feed-scope">
            <Button type="button" variant={scope === "all" ? "default" : "outline"} onClick={() => setScope("all")}>
              {t("feed.all")}
            </Button>
            <Button
              type="button"
              variant={scope === "friends" ? "default" : "outline"}
              onClick={() => {
                if (!user) {
                  openAccount(t("feed.signInFriends"));
                  return;
                }
                setScope("friends");
              }}
            >
              {t("feed.friends", { count: following.length })}
            </Button>
          </div>
          <div className="account-form">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("feed.search")}
            />
            {results.map((item) => {
              const added = following.some((friend) => friend.username === item.username);
              return (
                <div className="friend-row" key={item.id}>
                  <UsernameLabel username={item.username} link />
                  <Button type="button" variant="outline" onClick={() => void follow(item.username, !added)}>
                    {added ? t("feed.remove") : t("feed.add")}
                  </Button>
                </div>
              );
            })}
          </div>
          {notice ? <p>{notice}</p> : null}
          {loading ? (
            <p className="feed-status">{t("feed.loading")}</p>
          ) : items.length === 0 ? (
            <p className="feed-status">{t("feed.loading")}</p>
          ) : (
            <ul className="feed-list">
              {items.map((item) => (
                <li className="feed-card" key={`${item.feedKind}-${item.id}`}>
                  {item.feedKind === "announce" ? (
                    <div className="feed-card-head">
                      <span
                        className="feed-publisher-logo"
                        style={{ background: publisherColor(item.editorial) }}
                      >
                        {item.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.logoUrl}
                            alt={item.editorial}
                            className={publisherLogoInk(item.editorial) === "black" ? "is-ink" : undefined}
                          />
                        ) : (
                          <strong>{item.editorial}</strong>
                        )}
                      </span>
                      {item.updatedAt ? <time dateTime={item.updatedAt}>{relativeTime(item.updatedAt, lang)}</time> : null}
                    </div>
                  ) : (
                    <FeedHead username={item.username} updatedAt={item.updatedAt} />
                  )}
                  {item.feedKind === "board" ? (
                    <>
                      <p>{t("feed.publishedBingo")}</p>
                      <CoverBoard
                        year={item.year}
                        titles={item.titles}
                        editorials={item.editorials ?? []}
                        covers={item.covers ?? []}
                        anilistIds={item.anilistIds ?? []}
                        resolved={resolvedCovers}
                        onOpen={(title, anilistId, editorial) => setOpenManga({ title, anilistId, editorial })}
                      />
                    </>
                  ) : item.feedKind === "announce" ? (
                    <>
                      <p>{t("feed.announced", { editorial: item.editorial })}</p>
                      <CoverRow
                        year={item.year}
                        wishes={item.wishes}
                        resolved={resolvedCovers}
                        banner="count"
                        expanded={Boolean(expanded[item.id])}
                        limit={coverRowLimit}
                        onExpand={() => setExpanded((current) => ({ ...current, [item.id]: true }))}
                        onOpen={(title, anilistId, editorial) => setOpenManga({ title, anilistId, editorial })}
                      />
                    </>
                  ) : item.feedKind === "friend-hit" ? (
                    <>
                      <p>
                        <RichText
                          text={t(item.wishes.length === 1 ? "feed.friendHitOne" : "feed.friendHitMany", {
                            username: "{username}",
                            count: item.wishes.length,
                            editorial: item.editorial,
                          })}
                          slots={{ username: <UsernameLabel username={item.username} link /> }}
                        />
                      </p>
                      <CoverRow
                        year={item.year}
                        wishes={item.wishes}
                        resolved={resolvedCovers}
                        banner="none"
                        expanded={Boolean(expanded[item.id])}
                        limit={coverRowLimit}
                        onExpand={() => setExpanded((current) => ({ ...current, [item.id]: true }))}
                        onOpen={(title, anilistId, editorial) => setOpenManga({ title, anilistId, editorial })}
                      />
                    </>
                  ) : item.feedKind === "wishlist" ? (
                    <>
                      <p>{item.kind === "created" ? t("feed.listEdited") : t("feed.listAdded")}</p>
                      <WishGrid
                        year={item.year}
                        wishes={item.wishes ?? []}
                        expanded={Boolean(expanded[item.id])}
                        resolved={resolvedCovers}
                        onExpand={() => setExpanded((current) => ({ ...current, [item.id]: true }))}
                        onOpen={(title, anilistId, editorial) => setOpenManga({ title, anilistId, editorial })}
                      />
                    </>
                  ) : null}
                  {item.feedKind === "board" || item.feedKind === "wishlist" ? (
                    user?.id !== item.userId ? (
                      <Button type="button" variant={item.liked ? "default" : "outline"} onClick={() => void like(item)}>
                        {item.liked ? t("feed.liked") : t("feed.like")} · {item.likeCount}
                      </Button>
                    ) : (
                      <div className="feed-own-actions">
                        <p>
                          {t(item.likeCount === 1 ? "feed.likeOne" : "feed.likeMany", { count: item.likeCount })}
                        </p>
                        <Button type="button" variant="outline" onClick={() => void remove(item)}>
                          {t("feed.delete")}
                        </Button>
                      </div>
                    )
                  ) : null}
                  {(item.feedKind === "wishlist" && expanded[item.id] && (item.wishes?.length ?? 0) > 10) ||
                  ((item.feedKind === "friend-hit" || item.feedKind === "announce") &&
                    expanded[item.id] &&
                    item.wishes.length > coverRowLimit) ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setExpanded((current) => ({ ...current, [item.id]: false }))}
                    >
                      {t("feed.collapse")}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {nextOffset != null ? <div ref={sentinelRef} className="feed-status">{loadingMore ? t("feed.loading") : null}</div> : null}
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
