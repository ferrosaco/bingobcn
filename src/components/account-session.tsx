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
import { Bell, User } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { InstagramMark, TikTokMark, UsernameLabel, VerifiedMark, XMark } from "@/components/username-label";

function foldUsername(value: string): string {
  return value
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^a-z0-9.]/g, "")
    .replace(/\.{2,}/g, ".");
}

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
  const [user, setUser] = useState<AccountUser | null>(null);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [xOpen, setXOpen] = useState(false);
  const [xCode, setXCode] = useState("");
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [following, setFollowing] = useState<AccountUser[]>([]);
  const [followers, setFollowers] = useState<AccountUser[]>([]);
  const [friendsNotice, setFriendsNotice] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();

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
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openAccount = useCallback((nextReason?: string) => {
    setReason(nextReason ?? null);
    setNotice(null);
    setCreating(false);
    setOpen(true);
  }, []);

  async function submit(path: "/api/account/login" | "/api/account/register") {
    setNotice(null);
    if (path === "/api/account/register" && username.endsWith(".social")) {
      setNotice("Los usuarios acabados en .social solo se pueden crear con Bluesky.");
      return;
    }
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

  async function loadFriends() {
    setFriendsNotice(null);
    const response = await fetch("/api/feed/friends");
    const data = (await response.json()) as { following?: AccountUser[]; followers?: AccountUser[]; error?: string };
    if (!response.ok) {
      setFriendsNotice(data.error ?? "No se han podido leer tus amigos.");
      return;
    }
    setFollowing(data.following ?? []);
    setFollowers(data.followers ?? []);
  }

  async function setFriendFollow(username: string, follow: boolean) {
    setFriendsNotice(null);
    const response = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, follow }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setFriendsNotice(data.error ?? "No se ha podido actualizar.");
      return;
    }
    await loadFriends();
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
        className="notify-button"
        aria-label="Notificaciones"
        aria-pressed={pathname === "/notificaciones"}
        onClick={() => {
          if (pathname === "/notificaciones") {
            if (window.history.length > 1) router.back();
            else router.push("/feed");
            return;
          }
          router.push("/notificaciones");
        }}
      >
        <Bell aria-hidden="true" />
      </button>
      <button
        type="button"
        className="profile-button"
        aria-label={user ? `Cuenta de ${user.username}` : "Entrar"}
        onClick={() => openAccount()}
      >
        <User aria-hidden="true" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{user ? <UsernameLabel username={user.username} /> : creating ? "Crear cuenta" : "Mi cuenta"}</DialogTitle>
            {reason || !user ? (
              <DialogDescription>
                {reason ??
                  (creating
                    ? "Elige un usuario y una contraseña. No pedimos correo."
                    : "Entra para guardar tu bingo y tu lista, publicar y ver a tus amigos.")}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">Cuenta de @{user.username}</DialogDescription>
            )}
          </DialogHeader>
          {user ? (
            <div className="account-panel-body">
              <div className="account-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFriendsOpen(true);
                    void loadFriends();
                  }}
                >
                  Amigos
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setXCode(String(Math.floor(100000 + Math.random() * 900000)));
                    setXOpen(true);
                  }}
                >
                  <span className="account-social-logos">
                    <XMark />
                    <InstagramMark />
                    <TikTokMark />
                  </span>
                  Vincular redes sociales
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVerifyOpen(true)}
                >
                  <VerifiedMark className="account-verify-icon" />
                  Conseguir insignia de verificación
                </Button>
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
                  Cerrar sesión
                </Button>
              </div>
              <div className="account-danger">
                <p>Borrar</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!window.confirm("Se borrará tu bingo publicado del feed.")) return;
                    void fetch("/api/feed/publish", { method: "DELETE" }).then(async (response) => {
                      const data = (await response.json()) as { error?: string };
                      setNotice(response.ok ? "Tu bingo se ha borrado." : (data.error ?? "No se ha podido borrar."));
                    });
                  }}
                >
                  Borrar mi bingo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!window.confirm("Se borrará tu lista de deseos publicada del feed.")) return;
                    void fetch("/api/feed/wishlist", { method: "DELETE" }).then(async (response) => {
                      const data = (await response.json()) as { error?: string };
                      setNotice(response.ok ? "Tu lista de deseos se ha borrado." : (data.error ?? "No se ha podido borrar."));
                    });
                  }}
                >
                  Borrar mi lista de deseos
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!window.confirm("Se borrará tu cuenta, tu bingo publicado, tu lista, tus amigos y tus likes.")) return;
                    void fetch("/api/account", { method: "DELETE" }).then(async (response) => {
                      const data = (await response.json()) as { error?: string };
                      if (!response.ok) {
                        setNotice(data.error ?? "No se ha podido borrar la cuenta.");
                        return;
                      }
                      setUser(null);
                      setOpen(false);
                    });
                  }}
                >
                  Borrar toda mi cuenta
                </Button>
              </div>
            </div>
          ) : (
            <form
              className="account-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!accountsOpen) return;
                void submit(creating ? "/api/account/register" : "/api/account/login");
              }}
            >
              <label>
                Usuario
                <input
                  value={username}
                  onChange={(event) =>
                    setUsername(creating ? foldUsername(event.target.value) : event.target.value.toLocaleLowerCase("es"))
                  }
                  placeholder="tu.usuario"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                />
              </label>
              <label>
                Contraseña
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Contraseña"
                  autoComplete={creating ? "new-password" : "current-password"}
                />
              </label>
              <div className="account-actions">
                {creating ? (
                  <>
                    <Button type="submit" disabled={!accountsOpen}>
                      Crear cuenta
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setCreating(false)}>
                      Ya tengo cuenta
                    </Button>
                  </>
                ) : (
                  <>
                    <Button type="submit" disabled={!accountsOpen}>
                      Entrar
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!accountsOpen}
                      onClick={() => {
                        setCreating(true);
                        setUsername((value) => foldUsername(value));
                        setNotice(null);
                      }}
                    >
                      Crear cuenta
                    </Button>
                  </>
                )}
              </div>
              {!creating ? (
                <div className="account-social">
                  <p>O entra con</p>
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
                      Google
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </form>
          )}
          {notice ? <p className="account-notice">{notice}</p> : null}
          {!user && creating ? (
            <details className="account-privacy">
              <summary>Condiciones</summary>
              <p>
                Al crear una cuenta almacenamos tu usuario y tu contraseña, cifrada. Guardamos los bingos y listas que
                publiques, los amigos que agregues y los likes que des. No pedimos correo para registrarse y no
                almacenaremos las carátulas que subas desde tu dispositivo. Puedes cerrar sesión o eliminar la cuenta
                cuando quieras.
              </p>
            </details>
          ) : null}
          <div className="credits account-credits">
            <p className="credit">
              Web y app elaboradas por{" "}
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
      <Dialog open={friendsOpen} onOpenChange={setFriendsOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>Amigos</DialogTitle>
            <DialogDescription>Gente que sigues y gente que te sigue.</DialogDescription>
          </DialogHeader>
          {friendsNotice ? <p className="account-notice">{friendsNotice}</p> : null}
          <FriendGroup
            title="Sigues"
            empty="Todavía no sigues a nadie."
            people={following}
            following={following}
            onFollow={(username, follow) => void setFriendFollow(username, follow)}
          />
          <FriendGroup
            title="Te siguen"
            empty="Todavía no te sigue nadie."
            people={followers}
            following={following}
            onFollow={(username, follow) => void setFriendFollow(username, follow)}
          />
        </DialogContent>
      </Dialog>
      <Dialog open={xOpen} onOpenChange={setXOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>Redes sociales</DialogTitle>
            <DialogDescription className="sr-only">Código para vincular una red social</DialogDescription>
          </DialogHeader>
          <p className="x-link-code">{xCode}</p>
          <div className="x-link-copy">
            <p>
              ¡Hola! Si quieres que aparezca enlazada tu cuenta de alguna red social, mándame captura de esta pantalla a{" "}
              <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
                @jerdieh en X por MD.
              </a>{" "}
              Estoy intentando procesar todas las solicitudes del día entre las 20:00 y las 20:30. Este servicio lo
              ofrezco a mano y puedo tardar, así que ten paciencia. ^^’
            </p>
            <p>
              Por favor, ten en cuenta que solo se puede vincular una red social. No podré enlazar otra red si has
              creado la cuenta con Bluesky. Tampoco puedo enlazar tu Bluesky manualmente; si quieres hacerlo, borra tu
              cuenta y créala de nuevo con Bluesky.
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={verifyOpen} onOpenChange={setVerifyOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>Conseguir insignia de verificación</DialogTitle>
            <DialogDescription className="sr-only">Cómo pedir la insignia de verificación</DialogDescription>
          </DialogHeader>
          <div className="x-link-copy">
            <p>
              Si eres creador de contenido, o si trabajas o representas a alguna editorial, déjame un MD a{" "}
              <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
                @jerdieh en X por MD
              </a>{" "}
              y al lado de tu nombre de usuario se verá la insignia de verificación y, en su caso, el logo de la
              editorial afiliada.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </AccountContext.Provider>
  );
}

function FriendGroup({
  title,
  empty,
  people,
  following,
  onFollow,
}: {
  title: string;
  empty: string;
  people: AccountUser[];
  following: AccountUser[];
  onFollow: (username: string, follow: boolean) => void;
}) {
  return (
    <section className="account-friends">
      <p>{title}</p>
      {people.length === 0 ? <p className="account-friends-empty">{empty}</p> : null}
      {people.map((person) => {
        const added = following.some((friend) => friend.username === person.username);
        return (
          <div className="friend-row" key={person.id}>
            <UsernameLabel username={person.username} link />
            <Button type="button" variant="outline" onClick={() => onFollow(person.username, !added)}>
              {added ? "Dejar de seguir" : "Seguir"}
            </Button>
          </div>
        );
      })}
    </section>
  );
}
