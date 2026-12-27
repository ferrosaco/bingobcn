"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Bell, Check, Dices, List, Rss, User } from "lucide-react";

import { AccountProvider, useAccount } from "@/components/account-session";
import { UsernameLabel } from "@/components/username-label";

const TABS = [
  { href: "/feed", label: "Feed", icon: Rss },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/", label: "Bingo", icon: Dices },
  { href: "/aciertos", label: "Aciertos", icon: Check },
  { href: "/lista", label: "Mi lista", icon: List },
] as const;

function SiteNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, openAccount } = useAccount();

  function openNotifications() {
    if (pathname === "/notificaciones") {
      if (window.history.length > 1) router.back();
      else router.push("/feed");
      return;
    }
    router.push("/notificaciones");
  }

  return (
    <nav className="site-nav" aria-label="Secciones">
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
            <span>{tab.label}</span>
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
        <span>Notificaciones</span>
      </button>
      <button
        type="button"
        className="site-tab site-tab-desktop site-tab-account"
        aria-label={user ? `Cuenta de ${user.username}` : "Mi cuenta"}
        onClick={() => openAccount()}
      >
        <User aria-hidden="true" />
        <span>{user ? <UsernameLabel username={user.username} /> : "Mi cuenta"}</span>
      </button>
    </nav>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <AccountProvider>
      <div className="site-shell">
        {children}
        <SiteNav />
      </div>
    </AccountProvider>
  );
}
