"use client";

import { useEffect } from "react";

import { useAccount } from "@/components/account-session";

type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  isPluginAvailable?: (name: string) => boolean;
};

export function AppPush() {
  const { user, ready } = useAccount();

  useEffect(() => {
    if (!ready) return;
    const capacitor = (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
    if (!capacitor?.isNativePlatform?.() || !capacitor.isPluginAvailable?.("PushNotifications")) return;

    let cancelled = false;
    let remove: (() => void) | undefined;

    void (async () => {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      if (cancelled) return;
      const permission = await PushNotifications.requestPermissions();
      if (permission.receive !== "granted") return;
      const handle = await PushNotifications.addListener("registration", (token) => {
        const platform = capacitor.getPlatform?.() === "android" ? "android" : "ios";
        void fetch("/api/push/device", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: token.value, platform }),
        });
      });
      remove = () => {
        void handle.remove();
      };
      await PushNotifications.register();
    })().catch(() => undefined);

    return () => {
      cancelled = true;
      remove?.();
    };
  }, [ready, user?.id]);

  return null;
}
