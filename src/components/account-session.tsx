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
import { User } from "lucide-react";

import { LATEST_EVENT_YEAR } from "@/data/event-years";
import { loadBoard } from "@/lib/storage";

function BlueskyLogo() {
  return (
    <svg className="credit-logo credit-logo-bsky" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8z"
      />
    </svg>
  );
}

function XLogo() {
  return (
    <svg className="credit-logo credit-logo-x" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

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
        sources: record?.sources ?? [],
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

  return (
    <AccountContext.Provider value={value}>
      {children}
      <button
        type="button"
        className="profile-button"
        aria-label={user ? `Cuenta de ${user.displayName}` : "Entrar"}
        onClick={() => openAccount()}
      >
        <User aria-hidden="true" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{user ? user.displayName : "Tu cuenta"}</DialogTitle>
            <DialogDescription className={reason ? undefined : "sr-only"}>
              {reason ?? "Cuenta"}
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
                <Button
                  type="button"
                  variant="outline"
                  disabled={!accountsOpen}
                  onClick={() => {
                    window.location.href = "/api/auth/bluesky";
                  }}
                >
                  <BlueskyLogo />
                  Bluesky
                </Button>
                {google ? (
                  <Button type="button" variant="outline" onClick={() => (window.location.href = "/api/auth/google")}>
                    Entrar con Google
                  </Button>
                ) : null}
              </div>
            </div>
          )}
          {notice ? <p>{notice}</p> : null}
          <p className="account-privacy">
            La cuenta guarda el usuario, la contraseña cifrada y, si los usas, el bingo publicado, la lista, los amigos y
            los likes. No pedimos correo. Puedes salir cuando quieras.
          </p>
          <div className="credits account-credits">
            <p className="credit">
              Web elaborada por{" "}
              <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
                @jerdieh
                <XLogo />
              </a>
            </p>
            <p className="credit">
              El Bingo Barcelona es una idea original de{" "}
              <a href="https://bsky.app/profile/ounomachi.eurosky.social" target="_blank" rel="noreferrer">
                @ounomachi
                <BlueskyLogo />
              </a>
            </p>
            <p className="logo-copyright">El copyright de los logotipos pertenece a las respectivas editoriales.</p>
          </div>
        </DialogContent>
      </Dialog>
    </AccountContext.Provider>
  );
}
