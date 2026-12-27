"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Bell, Check, Dices, Languages, List, Rss, User } from "lucide-react";

import { AccountProvider, useAccount } from "@/components/account-session";
import { AppBlueskyReturn } from "@/components/app-bluesky-return";
import { AppPush } from "@/components/app-push";
import { UsernameLabel } from "@/components/username-label";
import { useI18n } from "@/i18n/language";

const TABS = [
  { href: "/feed", label: "nav.feed", icon: Rss },
  { href: "/stats", label: "nav.stats", icon: BarChart3 },
  { href: "/", label: "nav.bingo", icon: Dices },
  { href: "/aciertos", label: "nav.hits", icon: Check },
  { href: "/lista", label: "nav.list", icon: List },
] as const;

function SiteNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, openAccount } = useAccount();
  const { t, openLanguage } = useI18n();

  function openNotifications() {
    if (pathname === "/notificaciones") {
      if (window.history.length > 1) router.back();
      else router.push("/feed");
      return;
    }
    router.push("/notificaciones");
  }

  return (
    <nav className="site-nav" aria-label={t("nav.sections")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="site-nav-logo" src="/bingo-barcelona-logo.png" alt="Bingo Barcelona" />
      {TABS.map((tab) => {
        const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
        const Icon = tab.icon;
        const bingo = tab.href === "/";
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={["site-tab", bingo ? "site-tab-bingo" : "", active ? "is-active" : ""].filter(Boolean).join(" ")}
          >
            <Icon aria-hidden="true" />
            <span>{t(tab.label)}</span>
          </Link>
        );
      })}
      <button
        type="button"
        className={pathname === "/notificaciones" ? "site-tab site-tab-desktop is-active" : "site-tab site-tab-desktop"}
        aria-pressed={pathname === "/notificaciones"}
        onClick={openNotifications}
      >
        <Bell aria-hidden="true" />
        <span>{t("nav.notifications")}</span>
      </button>
      <button
        type="button"
        className="site-tab site-tab-desktop site-tab-language"
        onClick={() => openLanguage()}
      >
        <Languages aria-hidden="true" />
        <span>{t("nav.language")}</span>
      </button>
      <button
        type="button"
        className="site-tab site-tab-desktop site-tab-account"
        aria-label={user ? t("nav.accountOf", { username: user.username }) : t("nav.account")}
        onClick={() => openAccount()}
      >
        <User aria-hidden="true" />
        <span>{user ? <UsernameLabel username={user.username} /> : t("nav.account")}</span>
      </button>
    </nav>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <AccountProvider>
      <div className="site-shell">
        <AppPush />
        <AppBlueskyReturn />
        {children}
        <SiteNav />
      </div>
    </AccountProvider>
  );
}
