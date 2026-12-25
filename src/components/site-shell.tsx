"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Check, List, Rss } from "lucide-react";

import { AccountProvider } from "@/components/account-session";

const TABS = [
  { href: "/feed", label: "Feed", icon: Rss },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/", label: "Bingo" },
  { href: "/aciertos", label: "Aciertos", icon: Check },
  { href: "/lista", label: "Mi lista", icon: List },
] as const;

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

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <AccountProvider>
      <div className="site-shell">
        {children}
        <div className="credits site-credits">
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
        <nav className="site-nav" aria-label="Secciones">
          {TABS.map((tab) => {
            const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            const bingo = tab.href === "/";
            const Icon = "icon" in tab ? tab.icon : null;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-label={bingo ? "Bingo" : undefined}
                className={[ "site-tab", bingo ? "site-tab-bingo" : "", active ? "is-active" : "" ].filter(Boolean).join(" ")}
              >
                {bingo ? (
                  <span className="site-tab-mark">bingo</span>
                ) : (
                  <>
                    {Icon ? <Icon aria-hidden="true" /> : null}
                    <span>{tab.label}</span>
                  </>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </AccountProvider>
  );
}
