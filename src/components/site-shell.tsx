"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Check, Dices, List, Rss } from "lucide-react";

import { AccountProvider } from "@/components/account-session";

const TABS = [
  { href: "/feed", label: "Feed", icon: Rss },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/", label: "Bingo", icon: Dices },
  { href: "/aciertos", label: "Aciertos", icon: Check },
  { href: "/lista", label: "Mi lista", icon: List },
] as const;

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <AccountProvider>
      <div className="site-shell">
        {children}
        <nav className="site-nav" aria-label="Secciones">
          <p className="site-nav-brand">Bingo BCN</p>
          {TABS.map((tab) => {
            const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            const Icon = tab.icon;
            const bingo = tab.href === "/";
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={[ "site-tab", bingo ? "site-tab-bingo" : "", active ? "is-active" : "" ].filter(Boolean).join(" ")}
              >
                <Icon aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AccountProvider>
  );
}
