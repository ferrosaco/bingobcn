"use client";

import { useEffect } from "react";

import { useAccount } from "@/components/account-session";

const HANDOFF = "bingo-bsky-handoff";

export function AppBlueskyReturn() {
  const { refresh } = useAccount();

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const started = Date.now();

    async function claim() {
      if (cancelled) return;
      if (Date.now() - started > 15 * 60 * 1000) {
        window.localStorage.removeItem(HANDOFF);
        return;
      }
      const id = window.localStorage.getItem(HANDOFF);
      const query = id ? `?id=${encodeURIComponent(id)}` : "";
      try {
        const response = await fetch(`/api/auth/bluesky/handoff${query}`);
        const data = (await response.json()) as { ready?: boolean; error?: boolean; pending?: boolean };
        if (cancelled) return;
        if (data.ready) {
          window.localStorage.removeItem(HANDOFF);
          window.location.href = `/api/auth/bluesky/claim${query}`;
          return;
        }
        if (data.error) {
          window.localStorage.removeItem(HANDOFF);
          return;
        }
        if (!data.pending) return;
      } catch {
        // The next resume can try again.
      }
      timer = window.setTimeout(() => {
        void claim();
      }, 1200);
    }

    function resume() {
      if (document.visibilityState === "hidden") return;
      window.clearTimeout(timer);
      void claim();
      void refresh();
    }

    resume();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
    };
  }, [refresh]);

  return null;
}
