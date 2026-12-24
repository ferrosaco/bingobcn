"use client";

import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account-session";
import { Button } from "@/components/ui/button";

type Board = {
  id: string;
  displayName: string;
  year: number;
  score: number;
  titles: string[];
  hits: string[];
};

type User = { id: string; username: string; displayName: string };

export default function FeedPage() {
  const { user, openAccount } = useAccount();
  const [scope, setScope] = useState<"all" | "friends">("all");
  const [boards, setBoards] = useState<Board[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [followName, setFollowName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(
    async (nextScope = scope) => {
      const response = await fetch(`/api/feed?scope=${nextScope}`);
      const data = (await response.json()) as { boards?: Board[]; following?: User[]; error?: string };
      if (response.status === 401) {
        openAccount(data.error ?? "Entra para ver los bingos de tus amigos.");
        setScope("all");
        return;
      }
      if (!response.ok) {
        setNotice(data.error ?? "No se ha podido leer el feed.");
        setBoards([]);
        return;
      }
      setNotice(null);
      setBoards(data.boards ?? []);
      setFollowing(data.following ?? []);
    },
    [openAccount, scope],
  );

  useEffect(() => {
    void refresh(scope);
  }, [refresh, scope, user?.id]);

  async function follow() {
    if (!user) {
      openAccount("Entra para seguir a un amigo.");
      return;
    }
    setNotice(null);
    const response = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: followName, follow: true }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount("Entra para seguir a un amigo.");
      return;
    }
    if (!response.ok) {
      setNotice(data.error ?? "No se ha podido seguir.");
      return;
    }
    setFollowName("");
    await refresh();
  }

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Feed</h1>
          <p>Bingos publicados, sin filtrar por año.</p>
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
              value={followName}
              onChange={(event) => setFollowName(event.target.value)}
              placeholder="Usuario de un amigo"
            />
            <Button type="button" variant="outline" onClick={() => void follow()}>
              Seguir
            </Button>
            {following.length > 0 ? <p>Sigues a {following.map((item) => item.username).join(", ")}.</p> : null}
          </div>
          {notice ? <p>{notice}</p> : null}
          {boards.length === 0 ? (
            <p>Todavía no hay bingos publicados.</p>
          ) : (
            <ul className="feed-list">
              {boards.map((board) => (
                <li className="feed-card" key={board.id}>
                  <h3>
                    {board.displayName} · {board.year} · {board.score} puntos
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
      </div>
    </main>
  );
}
