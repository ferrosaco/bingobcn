"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { EventYear } from "@/data/event-years";

type User = { id: string; username: string; displayName: string };
type Board = {
  id: string;
  username: string;
  displayName: string;
  score: number;
  titles: string[];
  hits: string[];
  updatedAt: string;
};

export function AccountFeed({
  year,
  titles,
  editorials,
}: {
  year: EventYear;
  titles: string[];
  editorials: string[];
}) {
  const [ready, setReady] = useState(false);
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [google, setGoogle] = useState(false);
  const [pushReady, setPushReady] = useState(false);
  const [vapid, setVapid] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [bluesky, setBluesky] = useState("");
  const [followName, setFollowName] = useState("");
  const [scope, setScope] = useState<"all" | "friends">("all");
  const [boards, setBoards] = useState<Board[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  async function refreshAccount() {
    const response = await fetch("/api/account");
    const data = (await response.json()) as {
      ready: boolean;
      user: User | null;
      google: boolean;
      push: boolean;
      vapidPublicKey: string | null;
    };
    setAccountsOpen(data.ready);
    setUser(data.user);
    setGoogle(data.google);
    setPushReady(data.push);
    setVapid(data.vapidPublicKey);
    setReady(true);
  }

  const refreshFeed = useCallback(
    async (nextScope = scope) => {
      const response = await fetch(`/api/feed?year=${year}&scope=${nextScope}`);
      const data = (await response.json()) as { boards?: Board[]; following?: User[]; error?: string };
      if (!response.ok) {
        setNotice(data.error ?? "No se ha podido leer el feed.");
        setBoards([]);
        return;
      }
      setBoards(data.boards ?? []);
      setFollowing(data.following ?? []);
    },
    [scope, year],
  );

  useEffect(() => {
    void refreshAccount();
  }, []);

  useEffect(() => {
    if (!ready) return;
    void refreshFeed(scope);
  }, [ready, refreshFeed, scope]);

  async function submit(path: "/api/account/login" | "/api/account/register") {
    setNotice(null);
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = (await response.json()) as { user?: User; error?: string };
    if (!response.ok || !data.user) {
      setNotice(data.error ?? "No se ha podido entrar.");
      return;
    }
    setUser(data.user);
    setPassword("");
  }

  async function publish() {
    setNotice(null);
    const response = await fetch("/api/feed/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, titles, editorials }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setNotice(data.error ?? "No se ha podido publicar.");
      return;
    }
    setNotice("Tu bingo ya está en el feed. Las portadas no se publican.");
    await refreshFeed();
  }

  async function follow() {
    setNotice(null);
    const response = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: followName, follow: true }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setNotice(data.error ?? "No se ha podido seguir.");
      return;
    }
    setFollowName("");
    await refreshFeed();
  }

  async function enablePush() {
    if (!vapid || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setNotice("Este navegador no puede recibir avisos.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setNotice("Sin permiso no puedo enviarte avisos.");
      return;
    }
    const registration = await navigator.serviceWorker.register("/sw-push.js");
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapid,
    });
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
    });
    setNotice(response.ok ? "Avisos activados en este dispositivo." : "No se han podido activar los avisos.");
  }

  if (!ready) return null;

  return (
    <>
      <section className="account-bar" aria-label="Cuenta">
        {user ? (
          <>
            <p>
              Has entrado como <strong>{user.displayName}</strong>
            </p>
            <div className="account-actions">
              <Button type="button" onClick={() => void publish()}>
                Publicar mi bingo
              </Button>
              {pushReady ? (
                <Button type="button" variant="outline" onClick={() => void enablePush()}>
                  Activar avisos
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void fetch("/api/account/logout", { method: "POST" }).then(() => setUser(null));
                }}
              >
                Salir
              </Button>
            </div>
          </>
        ) : (
          <div className="account-form">
            <p>La cuenta es opcional. El cartón se puede usar sin entrar.</p>
            {!accountsOpen ? <p>Las cuentas se abrirán cuando el servidor tenga base de datos.</p> : null}
            <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Usuario" />
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña"
            />
            <div className="account-actions">
              <Button type="button" disabled={!accountsOpen} onClick={() => void submit("/api/account/login")}>
                Entrar
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!accountsOpen}
                onClick={() => void submit("/api/account/register")}
              >
                Crear cuenta
              </Button>
              {google ? (
                <Button type="button" variant="outline" onClick={() => (window.location.href = "/api/auth/google")}>
                  Entrar con Google
                </Button>
              ) : null}
            </div>
            <input
              value={bluesky}
              onChange={(event) => setBluesky(event.target.value)}
              placeholder="usuario.bsky.social"
            />
            <Button
              type="button"
              variant="outline"
              disabled={!accountsOpen || !bluesky.trim()}
              onClick={() => {
                window.location.href = `/api/auth/bluesky?handle=${encodeURIComponent(bluesky.trim())}`;
              }}
            >
              Entrar con Bluesky
            </Button>
          </div>
        )}
        {notice ? <p>{notice}</p> : null}
      </section>

      <section className="feed-panel" id="feed" aria-label="Feed">
        <h2>Feed</h2>
        <div className="account-actions">
          <Button type="button" variant={scope === "all" ? "default" : "outline"} onClick={() => setScope("all")}>
            Todos
          </Button>
          <Button
            type="button"
            variant={scope === "friends" ? "default" : "outline"}
            onClick={() => setScope("friends")}
          >
            Amigos
          </Button>
        </div>
        {user ? (
          <div className="account-form">
            <input
              value={followName}
              onChange={(event) => setFollowName(event.target.value)}
              placeholder="Usuario de un amigo"
            />
            <Button type="button" variant="outline" onClick={() => void follow()}>
              Seguir
            </Button>
            {following.length > 0 ? <p>Sigues a {following.map((item) => item.username).join(", ")}.</p> : null}
          </div>
        ) : null}
        {boards.length === 0 ? (
          <p>Todavía no hay bingos publicados de {year}.</p>
        ) : (
          <ul className="feed-list">
            {boards.map((board) => (
              <li className="feed-card" key={board.id}>
                <h3>
                  {board.displayName} · {board.score} puntos
                </h3>
                <p>{board.hits.length} aciertos</p>
                <ol className="feed-titles">
                  {board.titles.map((title, index) =>
                    title.trim() ? <li key={`${board.id}-${index}`}>{title}</li> : null,
                  )}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
