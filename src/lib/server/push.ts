import * as webpush from "web-push";

import type { Lang } from "@/i18n/translate";
import { sendNativePush } from "@/lib/server/push-native";
import { languagesForUsers, pushDevices, pushForUsers } from "@/lib/server/store";

export type PushPayload = { title: string; body: string };
export type PushMessage = PushPayload | ((lang: Lang) => PushPayload);

function configured(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

function payloadFor(message: PushMessage, lang: Lang): PushPayload {
  return typeof message === "function" ? message(lang) : message;
}

async function langsFor(userIds: (string | null)[]): Promise<Map<string, Lang>> {
  return languagesForUsers([...new Set(userIds.filter((id): id is string => Boolean(id)))]);
}

export async function sendPush(userIds: string[] | "all", message: PushMessage): Promise<number> {
  if (!configured()) return 0;
  webpush.setVapidDetails(
    "mailto:bingo@bingobcn.eu",
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const subscriptions = await pushForUsers(userIds);
  const langs = await langsFor(subscriptions.map((item) => item.userId));
  let sent = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: subscription.keys },
          JSON.stringify(payloadFor(message, langs.get(subscription.userId) ?? "es")),
        );
        sent += 1;
      } catch {
        // A stale subscription should not stop the rest.
      }
    }),
  );
  return sent;
}

export async function sendAppPush(userIds: string[] | "all", message: PushMessage) {
  const devices = await pushDevices(userIds);
  const langs = await langsFor(devices.map((device) => device.userId));
  return sendNativePush(
    devices.map((device) => ({
      ...device,
      payload: payloadFor(message, device.userId ? (langs.get(device.userId) ?? "es") : "es"),
    })),
  );
}
