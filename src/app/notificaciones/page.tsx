"use client";

import { Check, Heart, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account-session";
import { UsernameLabel } from "@/components/username-label";
import { Button } from "@/components/ui/button";
import { publisherColor, publisherLogo } from "@/data/publishers";
import { RichText, useI18n } from "@/i18n/language";
import { relativeTime } from "@/lib/relative-time";

type NotificationItem = {
  id: string;
  kind: "like" | "follow" | "announce" | "hit";
  username: string;
  text: string;
  createdAt: string;
  editorial?: string;
  logoUrl?: string | null;
  target?: "board" | "list";
  count?: number;
  followsBack?: boolean;
  title?: string;
};

export default function NotificationsPage() {
  const { user, openAccount, ready } = useAccount();
  const { t, te, lang } = useI18n();
  const i18nRef = useRef({ t, te });
  i18nRef.current = { t, te };
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setLoading(false);
      setItems([]);
      return;
    }
    setLoading(true);
    void fetch("/api/notifications")
      .then(async (response) => {
        const data = (await response.json()) as { items?: NotificationItem[]; error?: string };
        if (response.status === 401) {
          openAccount(data.error ? i18nRef.current.te(data.error) : i18nRef.current.t("notify.signIn"));
          setItems([]);
          return;
        }
        if (!response.ok) {
          setNotice(data.error ? i18nRef.current.te(data.error) : i18nRef.current.t("notify.loadFailed"));
          setItems([]);
          return;
        }
        setNotice(null);
        setItems(data.items ?? []);
      })
      .catch(() => {
        setNotice(i18nRef.current.t("notify.loadFailed"));
        setItems([]);
      })
      .finally(() => setLoading(false));
  }, [openAccount, ready, user]);

  async function followBack(username: string) {
    setBusy(username);
    try {
      const response = await fetch("/api/feed/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, follow: true }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setNotice(data.error ? te(data.error) : t("notify.followFailed"));
        return;
      }
      setItems((current) =>
        current.map((item) => (item.kind === "follow" && item.username === username ? { ...item, followsBack: true } : item)),
      );
    } catch {
      setNotice(t("notify.followFailed"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>{t("nav.notifications")}</h1>
        </header>
        <section className="feed-panel" aria-label={t("nav.notifications")}>
          {!user ? (
            <div className="account-actions">
              <p>{t("notify.signInBody")}</p>
              <Button type="button" onClick={() => openAccount(t("notify.signIn"))}>
                {t("nav.signIn")}
              </Button>
            </div>
          ) : loading ? (
            <p className="feed-status">{t("notify.loading")}</p>
          ) : notice ? (
            <p>{notice}</p>
          ) : items.length === 0 ? (
            <p className="feed-status">{t("notify.empty")}</p>
          ) : (
            <ul className="feed-list">
              {items.map((item) => (
                <li className="feed-card notify-card" key={item.id}>
                  {item.kind === "announce" && (item.logoUrl || publisherLogo(item.editorial ?? item.username)) ? (
                    <span className="notify-logo-bg" aria-hidden="true">
                      <span
                        className="notify-logo-wash"
                        style={{ background: publisherColor(item.editorial ?? item.username) }}
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.logoUrl || publisherLogo(item.editorial ?? item.username) || ""} alt="" />
                    </span>
                  ) : null}
                  <div className="notify-row">
                    {item.kind === "announce" ? null : item.kind === "follow" ? (
                      <span className="notify-icon" aria-hidden="true">
                        <UserPlus />
                      </span>
                    ) : item.kind === "hit" ? (
                      <span className="notify-icon" aria-hidden="true">
                        <Check />
                      </span>
                    ) : (
                      <span className="notify-icon" aria-hidden="true">
                        <Heart />
                      </span>
                    )}
                    <div className="notify-copy">
                      <p>
                        {item.kind === "announce" ? (
                          t((item.count ?? 0) === 1 ? "notify.announcedOne" : "notify.announcedMany", {
                            editorial: item.editorial ?? item.username,
                            count: item.count ?? 0,
                          })
                        ) : item.kind === "follow" ? (
                          <>
                            <UsernameLabel username={item.username} link /> {t("notify.follows")}
                          </>
                        ) : item.kind === "hit" ? (
                          t("notify.hit", { title: item.title ?? "" })
                        ) : (
                          <RichText
                            text={t(item.target === "list" || item.text.includes("lista") ? "notify.likedList" : "notify.likedBingo", {
                              username: "{username}",
                            })}
                            slots={{ username: <UsernameLabel username={item.username} link /> }}
                          />
                        )}
                      </p>
                      {item.createdAt ? <time dateTime={item.createdAt}>{relativeTime(item.createdAt, lang)}</time> : null}
                    </div>
                    {item.kind === "follow" && !item.followsBack ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy === item.username}
                        onClick={() => void followBack(item.username)}
                      >
                        {t("notify.followBack")}
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
