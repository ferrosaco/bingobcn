"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const IOS_KEY = "bingobcn-ios-install-dismissed";

function isMobile() {
  return window.matchMedia("(max-width: 900px)").matches;
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function Pwa() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    if (!isMobile() || isStandalone()) return;

    if (isIos()) {
      try {
        if (localStorage.getItem(IOS_KEY) !== "1") setIosHint(true);
      } catch {
        setIosHint(true);
      }
      return;
    }

    function onPrompt(event: Event) {
      const promptEvent = event as BeforeInstallPromptEvent;
      event.preventDefault();
      void promptEvent.prompt().catch(() => setInstallEvent(promptEvent));
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function dismissIos() {
    try {
      localStorage.setItem(IOS_KEY, "1");
    } catch {
      // El aviso se cierra igual si el almacenamiento no está disponible.
    }
    setIosHint(false);
  }

  async function install() {
    if (!installEvent) return;
    const pending = installEvent;
    setInstallEvent(null);
    try {
      await pending.prompt();
    } catch {
      setInstallEvent(pending);
    }
  }

  if (iosHint) {
    return (
      <div className="install-hint" role="dialog" aria-label="Guardar como app">
        <p>Para guardarla como app, pulsa Compartir y luego Añadir a pantalla de inicio.</p>
        <button type="button" onClick={dismissIos} aria-label="Cerrar">
          ×
        </button>
      </div>
    );
  }

  if (!installEvent) return null;

  return (
    <div className="install-hint">
      <p>Guárdala en la pantalla de inicio.</p>
      <button type="button" className="install-hint-go" onClick={() => void install()}>
        Instalar
      </button>
    </div>
  );
}
