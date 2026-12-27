import * as webpush from "web-push";

import { sendNativePush } from "@/lib/server/push-native";
import { pushDevices, pushForUsers } from "@/lib/server/store";

function configured(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

export async function sendPush(
  userIds: string[] | "all",
  payload: { title: string; body: string },
): Promise<number> {
  if (!configured()) return 0;
  webpush.setVapidDetails(
    "mailto:bingo@bingobcn.eu",
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const subscriptions = await pushForUsers(userIds);
  let sent = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: subscription.keys },
          JSON.stringify(payload),
        );
        sent += 1;
      } catch {
        // A stale subscription should not stop the rest.
      }
    }),
  );
  return sent;
}

export async function sendAppPush(userIds: string[] | "all", payload: { title: string; body: string }) {
  return sendNativePush(await pushDevices(userIds), payload);
}
