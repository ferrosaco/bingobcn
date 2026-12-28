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
import { Bell, Languages, User } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { InstagramMark, TikTokMark, UsernameLabel, VerifiedMark, XMark } from "@/components/username-label";
import { RichText, useI18n } from "@/i18n/language";
import { LANGS, isLang, type Lang } from "@/i18n/translate";
import { startAppBlueskyLogin } from "@/lib/bluesky-app-login";
import { inNativeApp } from "@/lib/native-app";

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
  const [signupLang, setSignupLang] = useState<Lang>("es");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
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
  const { t, te, openLanguage, lang, setLang } = useI18n();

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

  useEffect(() => {
    if (!ready || !user) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("cuenta") !== "idioma") return;
    openLanguage();
    params.delete("cuenta");
    const next = `${window.location.pathname}${params.size ? `?${params}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", next);
  }, [ready, user, openLanguage]);

  const openAccount = useCallback((nextReason?: string) => {
    setReason(nextReason ?? null);
    setNotice(null);
    setCreating(false);
    setOpen(true);
  }, []);

  async function submit(path: "/api/account/login" | "/api/account/register") {
    setNotice(null);
    if (path === "/api/account/register" && username.endsWith(".social")) {
      setNotice(t("account.socialOnly"));
      return;
    }
    if (path === "/api/account/register" && !ageConfirmed) {
      setNotice(t("account.ageRequired"));
      return;
    }
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        path === "/api/account/register"
          ? { username, password, language: signupLang, ageConfirmed }
          : { username, password },
      ),
    });
    const data = (await response.json()) as { user?: AccountUser; error?: string };
    if (!response.ok || !data.user) {
      setNotice(data.error ? te(data.error) : t("account.signInFailed"));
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
      setFriendsNotice(data.error ? te(data.error) : t("account.friendsFailed"));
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
      setFriendsNotice(data.error ? te(data.error) : t("account.updateFailed"));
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
        aria-label={t("nav.notifications")}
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
        aria-label={user ? t("nav.accountOf", { username: user.username }) : t("nav.signIn")}
        onClick={() => openAccount()}
      >
        <User aria-hidden="true" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{user ? <UsernameLabel username={user.username} /> : creating ? t("account.create") : t("nav.account")}</DialogTitle>
            {reason || !user ? (
              <DialogDescription>
                {reason ??
                  (creating
                    ? t("account.createHint")
                    : t("account.signInHint"))}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">{t("account.of", { username: user.username })}</DialogDescription>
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
                  {t("account.friends")}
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
                  {t("account.linkSocial")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVerifyOpen(true)}
                >
                  <VerifiedMark className="account-verify-icon" />
                  {t("account.verify")}
                </Button>
                <Button type="button" variant="outline" onClick={() => openLanguage()}>
                  <Languages aria-hidden="true" />
                  {t("lang.choose")}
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
                  {t("account.logout")}
                </Button>
              </div>
              <div className="account-danger">
                <p>{t("account.delete")}</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!window.confirm(t("account.confirmBingo"))) return;
                    void fetch("/api/feed/publish", { method: "DELETE" }).then(async (response) => {
                      const data = (await response.json()) as { error?: string };
                      setNotice(response.ok ? t("account.bingoDeleted") : data.error ? te(data.error) : t("account.deleteFailed"));
                    });
                  }}
                >
                  {t("account.deleteBingo")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!window.confirm(t("account.confirmList"))) return;
                    void fetch("/api/feed/wishlist", { method: "DELETE" }).then(async (response) => {
                      const data = (await response.json()) as { error?: string };
                      setNotice(response.ok ? t("account.listDeleted") : data.error ? te(data.error) : t("account.deleteFailed"));
                    });
                  }}
                >
                  {t("account.deleteList")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!window.confirm(t("account.confirmAccount"))) return;
                    void fetch("/api/account", { method: "DELETE" }).then(async (response) => {
                      const data = (await response.json()) as { error?: string };
                      if (!response.ok) {
                        setNotice(data.error ? te(data.error) : t("account.deleteAccountFailed"));
                        return;
                      }
                      setUser(null);
                      setOpen(false);
                    });
                  }}
                >
                  {t("account.deleteAccount")}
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
                {t("account.username")}
                <input
                  value={username}
                  onChange={(event) =>
                    setUsername(creating ? foldUsername(event.target.value) : event.target.value.toLocaleLowerCase("es"))
                  }
                  placeholder={t("account.usernamePlaceholder")}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                />
              </label>
              <label>
                {t("account.password")}
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t("account.password")}
                  autoComplete={creating ? "new-password" : "current-password"}
                />
              </label>
              {creating ? (
                <label className="account-age">
                  <input
                    type="checkbox"
                    checked={ageConfirmed}
                    onChange={(event) => {
                      setAgeConfirmed(event.target.checked);
                      setNotice(null);
                    }}
                  />
                  <span>{t("account.ageConfirm")}</span>
                </label>
              ) : null}
              {creating ? (
                <label>
                  {t("account.language")}
                  <select
                    value={signupLang}
                    onChange={(event) => {
                      const next = event.target.value;
                      if (!isLang(next)) return;
                      setSignupLang(next);
                      setLang(next);
                    }}
                  >
                    {LANGS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <div className="account-actions">
                {creating ? (
                  <>
                    <Button type="submit" disabled={!accountsOpen}>
                      {t("account.create")}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setCreating(false)}>
                      {t("account.haveAccount")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button type="submit" disabled={!accountsOpen}>
                      {t("nav.signIn")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!accountsOpen}
                      onClick={() => {
                        setCreating(true);
                        setSignupLang(lang);
                        setAgeConfirmed(false);
                        setUsername((value) => foldUsername(value));
                        setNotice(null);
                      }}
                    >
                      {t("account.create")}
                    </Button>
                  </>
                )}
              </div>
              {!creating ? (
                <div className="account-social">
                  <p>{t("account.orSignIn")}</p>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!accountsOpen}
                    onClick={() => {
                      if (!inNativeApp()) {
                        window.location.href = "/api/auth/bluesky";
                        return;
                      }
                      setNotice(null);
                      void startAppBlueskyLogin()
                        .then((redirect) => {
                          window.location.href = redirect;
                        })
                        .catch(() => {
                          setNotice(t("account.signInFailed"));
                        });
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
              <Button type="button" variant="outline" onClick={() => openLanguage()}>
                <Languages aria-hidden="true" />
                {t("lang.choose")}
              </Button>
            </form>
          )}
          {notice ? <p className="account-notice">{notice}</p> : null}
          {!user && creating ? (
            <details className="account-privacy">
              <summary>{t("account.terms")}</summary>
              <p>{t("account.termsBody")}</p>
            </details>
          ) : null}
          <div className="credits account-credits">
            <p className="credit">
              <RichText
                text={t("account.madeBy")}
                slots={{
                  gl: (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="credit-flag" src="/flags/gl.svg" alt="" />
                  ),
                  en: (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="credit-flag" src="/flags/en.svg" alt="" />
                  ),
                }}
              />{" "}
              <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
                @jerdieh
                <XLogo />
              </a>
            </p>
            <p className="credit">
              {t("account.ideaBy")}{" "}
              <a href="https://bsky.app/profile/ounomachi.eurosky.social" target="_blank" rel="noreferrer">
                @ounomachi
                <BlueskyLogo />
              </a>
            </p>
            <p className="credit credit-translators">
              <RichText
                text={t("account.translatedCa")}
                slots={{
                  flag: (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="credit-flag" src="/flags/ca.svg" alt="" />
                  ),
                }}
              />{" "}
              <a href="https://x.com" target="_blank" rel="noreferrer">
                @xxx
                <XLogo />
              </a>
            </p>
            <p className="credit">
              <RichText
                text={t("account.translatedEu")}
                slots={{
                  flag: (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="credit-flag" src="/flags/eu.svg" alt="" />
                  ),
                }}
              />{" "}
              <a href="https://x.com" target="_blank" rel="noreferrer">
                @xxx
                <XLogo />
              </a>
            </p>
            <p className="credit">
              <RichText
                text={t("account.translatedJa")}
                slots={{
                  flag: (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="credit-flag" src="/flags/ja.svg" alt="" />
                  ),
                }}
              />{" "}
              <a href="https://x.com" target="_blank" rel="noreferrer">
                @xxx
                <XLogo />
              </a>
            </p>
            <p className="logo-copyright">{t("account.logoCopyright")}</p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={friendsOpen} onOpenChange={setFriendsOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{t("account.friendsTitle")}</DialogTitle>
            <DialogDescription>{t("account.friendsHint")}</DialogDescription>
          </DialogHeader>
          {friendsNotice ? <p className="account-notice">{friendsNotice}</p> : null}
          <FriendGroup
            title={t("account.following")}
            empty={t("account.followingEmpty")}
            people={following}
            following={following}
            onFollow={(username, follow) => void setFriendFollow(username, follow)}
          />
          <FriendGroup
            title={t("account.followers")}
            empty={t("account.followersEmpty")}
            people={followers}
            following={following}
            onFollow={(username, follow) => void setFriendFollow(username, follow)}
          />
        </DialogContent>
      </Dialog>
      <Dialog open={xOpen} onOpenChange={setXOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{t("account.socialTitle")}</DialogTitle>
            <DialogDescription className="sr-only">{t("account.socialHint")}</DialogDescription>
          </DialogHeader>
          <p className="x-link-code">{xCode}</p>
          <div className="x-link-copy">
            <p>
              <RichText
                text={t("account.socialBody")}
                slots={{
                  handle: (
                    <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
                      {t("account.socialHandle")}
                    </a>
                  ),
                }}
              />
            </p>
            <p>{t("account.socialNote")}</p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={verifyOpen} onOpenChange={setVerifyOpen}>
        <DialogContent className="account-dialog">
          <DialogHeader>
            <DialogTitle>{t("account.verifyTitle")}</DialogTitle>
            <DialogDescription className="sr-only">{t("account.verifyHint")}</DialogDescription>
          </DialogHeader>
          <div className="x-link-copy">
            <p>
              <RichText
                text={t("account.verifyBody")}
                slots={{
                  handle: (
                    <a href="https://x.com/jerdieh" target="_blank" rel="noreferrer">
                      {t("account.verifyHandle")}
                    </a>
                  ),
                }}
              />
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
  const { t } = useI18n();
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
              {added ? t("account.unfollow") : t("account.follow")}
            </Button>
          </div>
        );
      })}
    </section>
  );
}
