"use client";

import { useEffect } from "react";

import { useAccount } from "@/components/account-session";
import { BLUESKY_HANDOFF_EVENT, BLUESKY_HANDOFF_STORAGE } from "@/lib/bluesky-app-login";

export function AppBlueskyReturn() {
  const { refresh } = useAccount();

  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    async function claim() {
      if (cancelled) return;
      const id = window.localStorage.getItem(BLUESKY_HANDOFF_STORAGE);
      const query = id ? `?id=${encodeURIComponent(id)}` : "";
      try {
        const response = await fetch(`/api/auth/bluesky/handoff${query}`);
        const data = (await response.json()) as { ready?: boolean; error?: boolean; pending?: boolean };
        if (cancelled) return;
        if (data.ready) {
          window.localStorage.removeItem(BLUESKY_HANDOFF_STORAGE);
          window.location.href = `/api/auth/bluesky/claim${query}`;
          return;
        }
        if (data.error) {
          window.localStorage.removeItem(BLUESKY_HANDOFF_STORAGE);
          return;
        }
        if (!data.pending && !id) return;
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
    window.addEventListener("focus", resume);
    window.addEventListener(BLUESKY_HANDOFF_EVENT, resume);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener(BLUESKY_HANDOFF_EVENT, resume);
    };
  }, [refresh]);

  return null;
}
