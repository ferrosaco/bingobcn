"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LATEST_EVENT_YEAR } from "@/data/event-years";
import { loadBoard } from "@/lib/storage";

export type AccountUser = { id: string; username: string; displayName: string };

type AccountContextValue = {
  ready: boolean;
  accountsOpen: boolean;
  user: AccountUser | null;
  google: boolean;
  pushReady: boolean;
  notice: string | null;
  openAccount: (reason?: string) => void;
  refresh: () => Promise<void>;
};

const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("La cuenta no está disponible.");
  return value;
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [google, setGoogle] = useState(false);
  const [pushReady, setPushReady] = useState(false);
  const [vapid, setVapid] = useState<string | null>(null);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [bluesky, setBluesky] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/account");
    const data = (await response.json()) as {
      ready: boolean;
      user: AccountUser | null;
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
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openAccount = useCallback((nextReason?: string) => {
    setReason(nextReason ?? null);
    setNotice(null);
    setOpen(true);
  }, []);

  async function submit(path: "/api/account/login" | "/api/account/register") {
    setNotice(null);
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = (await response.json()) as { user?: AccountUser; error?: string };
    if (!response.ok || !data.user) {
      setNotice(data.error ?? "No se ha podido entrar.");
      return;
    }
    setUser(data.user);
    setPassword("");
    setOpen(false);
  }

  async function publish() {
    setNotice(null);
    const { record } = await loadBoard(LATEST_EVENT_YEAR);
    const response = await fetch("/api/feed/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        year: LATEST_EVENT_YEAR,
        titles: record?.titles ?? [],
        editorials: record?.editorials ?? [],
      }),
    });
    const data = (await response.json()) as { error?: string };
    setNotice(response.ok ? "Tu bingo ya está en el feed. Las portadas no se publican." : (data.error ?? "No se ha podido publicar."));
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

  const value = useMemo(
    () => ({ ready, accountsOpen, user, google, pushReady, notice, openAccount, refresh }),
    [ready, accountsOpen, user, google, pushReady, notice, openAccount, refresh],
  );

  const initial = user?.displayName.trim().charAt(0).toUpperCase() || "";

  return (
    <AccountContext.Provider value={value}>
      {children}
      <button
        type="button"
        className="profile-button"
        aria-label={user ? `Cuenta de ${user.displayName}` : "Entrar"}
        onClick={() => openAccount()}
      >
        {user ? <span>{initial}</span> : <span className="profile-guest" aria-hidden="true" />}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{user ? user.displayName : "Tu cuenta"}</DialogTitle>
            <DialogDescription>
              {reason ?? "La cuenta es opcional. El cartón se puede usar sin entrar."}
            </DialogDescription>
          </DialogHeader>
          {user ? (
            <div className="account-actions">
              <Button type="button" onClick={() => void publish()}>
                Publicar mi bingo de {LATEST_EVENT_YEAR}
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
                  void fetch("/api/account/logout", { method: "POST" }).then(() => {
                    setUser(null);
                    setOpen(false);
                  });
                }}
              >
                Salir
              </Button>
            </div>
          ) : (
            <div className="account-form">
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
        </DialogContent>
      </Dialog>
    </AccountContext.Provider>
  );
}
