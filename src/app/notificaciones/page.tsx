"use client";

import { useEffect, useState } from "react";

import { useAccount } from "@/components/account-session";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/lib/relative-time";

type NotificationItem = {
  id: string;
  kind: "like" | "follow" | "hit" | "friend-hit" | "announce";
  username: string;
  text: string;
  createdAt: string;
};

const GROUPS: { kind: NotificationItem["kind"]; title: string }[] = [
  { kind: "like", title: "Likes" },
  { kind: "follow", title: "Gente que te sigue" },
  { kind: "announce", title: "Anuncios de licencias" },
  { kind: "hit", title: "Anuncios de aciertos" },
  { kind: "friend-hit", title: "Aciertos de tus amigos" },
];

export default function NotificationsPage() {
  const { user, openAccount, ready } = useAccount();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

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

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Notificaciones</h1>
        </header>
        <section className="feed-panel" aria-label="Notificaciones">
          {!user ? (
            <div className="account-actions">
              <p>Entra para ver tus likes, seguidores, anuncios de licencias y aciertos.</p>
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
            GROUPS.map((group) => {
              const groupItems = items.filter((item) => item.kind === group.kind);
              return (
                <section className="notify-group" key={group.kind}>
                  <h2>{group.title}</h2>
                  {groupItems.length === 0 ? (
                    <p>Nada por aquí todavía.</p>
                  ) : (
                    <ul className="feed-list">
                      {groupItems.map((item) => (
                        <li className="feed-card" key={item.id}>
                          <div className="feed-card-head">
                            <p>{item.text}</p>
                            {item.createdAt ? <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time> : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}
