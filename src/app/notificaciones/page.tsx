"use client";

import { Heart, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account-session";
import { UsernameLabel } from "@/components/username-label";
import { Button } from "@/components/ui/button";
import { publisherColor, publisherLogo } from "@/data/publishers";
import { relativeTime } from "@/lib/relative-time";

type NotificationItem = {
  id: string;
  kind: "like" | "follow" | "announce";
  username: string;
  text: string;
  createdAt: string;
  editorial?: string;
  logoUrl?: string | null;
  followsBack?: boolean;
};

export default function NotificationsPage() {
  const { user, openAccount, ready } = useAccount();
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
          openAccount(data.error ?? "Entra para ver tus notificaciones.");
          setItems([]);
          return;
        }
        if (!response.ok) {
          setNotice(data.error ?? "No se han podido leer las notificaciones.");
          setItems([]);
          return;
        }
        setNotice(null);
        setItems(data.items ?? []);
      })
      .catch(() => {
        setNotice("No se han podido leer las notificaciones.");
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
        setNotice(data.error ?? "No se ha podido seguir.");
        return;
      }
      setItems((current) =>
        current.map((item) => (item.kind === "follow" && item.username === username ? { ...item, followsBack: true } : item)),
      );
    } catch {
      setNotice("No se ha podido seguir.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Notificaciones</h1>
        </header>
        <section className="feed-panel" aria-label="Notificaciones">
          {!user ? (
            <div className="account-actions">
              <p>Entra para ver tus likes, seguidores y anuncios de licencias.</p>
              <Button type="button" onClick={() => openAccount("Entra para ver tus notificaciones.")}>
                Entrar
              </Button>
            </div>
          ) : loading ? (
            <p className="feed-status">Cargando notificaciones… Espera un momento.</p>
          ) : notice ? (
            <p>{notice}</p>
          ) : items.length === 0 ? (
            <p className="feed-status">Todavía no hay notificaciones.</p>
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
                    ) : (
                      <span className="notify-icon" aria-hidden="true">
                        <Heart />
                      </span>
                    )}
                    <div className="notify-copy">
                      <p>
                        {item.kind === "announce" ? (
                          item.text
                        ) : item.kind === "follow" ? (
                          <>
                            <UsernameLabel username={item.username} link /> te sigue.
                          </>
                        ) : (
                          <>
                            ¡A <UsernameLabel username={item.username} link /> le gusta{" "}
                            {item.text.includes("lista") ? "tu lista" : "tu bingo"}!
                          </>
                        )}
                      </p>
                      {item.createdAt ? <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time> : null}
                    </div>
                    {item.kind === "follow" && !item.followsBack ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy === item.username}
                        onClick={() => void followBack(item.username)}
                      >
                        Seguir también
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
