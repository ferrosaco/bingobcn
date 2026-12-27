import { createSign } from "node:crypto";

import { deletePushDevice, type PushDevice } from "@/lib/server/store";

type PushPayload = { title: string; body: string };

function pem(value: string) {
  return value.includes("\\n") ? value.replace(/\\n/g, "\n") : value;
}

function b64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function apnsReady() {
  return Boolean(process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID && process.env.APNS_PRIVATE_KEY);
}

function fcmReady() {
  return Boolean(process.env.FCM_PROJECT_ID && process.env.FCM_CLIENT_EMAIL && process.env.FCM_PRIVATE_KEY);
}

let apnsToken: { value: string; at: number } | null = null;
let fcmAccess: { value: string; at: number } | null = null;

function apnsJwt() {
  if (apnsToken && Date.now() - apnsToken.at < 40 * 60 * 1000) return apnsToken.value;
  const header = b64url(JSON.stringify({ alg: "ES256", kid: process.env.APNS_KEY_ID }));
  const claims = b64url(JSON.stringify({ iss: process.env.APNS_TEAM_ID, iat: Math.floor(Date.now() / 1000) }));
  const signer = createSign("SHA256");
  signer.update(`${header}.${claims}`);
  const signature = signer.sign({ key: pem(process.env.APNS_PRIVATE_KEY!), dsaEncoding: "ieee-p1363" });
  const value = `${header}.${claims}.${b64url(signature)}`;
  apnsToken = { value, at: Date.now() };
  return value;
}

async function fcmAccessToken() {
  if (fcmAccess && Date.now() - fcmAccess.at < 40 * 60 * 1000) return fcmAccess.value;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: process.env.FCM_CLIENT_EMAIL,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const assertion = `${header}.${claims}.${b64url(signer.sign(pem(process.env.FCM_PRIVATE_KEY!)))}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const data = (await response.json()) as { access_token?: string };
  if (!response.ok || !data.access_token) throw new Error("FCM");
  fcmAccess = { value: data.access_token, at: Date.now() };
  return data.access_token;
}

async function sendApns(token: string, payload: PushPayload, host: string) {
  const response = await fetch(`https://${host}/3/device/${token}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${apnsJwt()}`,
      "apns-topic": process.env.APNS_BUNDLE_ID || "app.bingobcn",
      "apns-push-type": "alert",
      "apns-priority": "10",
    },
    body: JSON.stringify({
      aps: { alert: { title: payload.title, body: payload.body }, sound: "default" },
    }),
  });
  if (response.ok) return true;
  const detail = await response.text();
  if (response.status === 410 || detail.includes("BadDeviceToken") || detail.includes("Unregistered")) {
    if (host === "api.push.apple.com" && detail.includes("BadDeviceToken")) {
      return sendApns(token, payload, "api.sandbox.push.apple.com");
    }
    await deletePushDevice(token);
  }
  return false;
}

async function sendFcm(token: string, payload: PushPayload) {
  const access = await fcmAccessToken();
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${process.env.FCM_PROJECT_ID}/messages:send`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${access}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title: payload.title, body: payload.body },
        },
      }),
    },
  );
  if (response.ok) return true;
  const detail = await response.text();
  if (response.status === 404 || detail.includes("UNREGISTERED") || detail.includes("NOT_FOUND")) {
    await deletePushDevice(token);
  }
  return false;
}

export async function sendNativePush(devices: (PushDevice & { payload: PushPayload })[]) {
  let sent = 0;
  await Promise.all(
    devices.map(async (device) => {
      try {
        const ok =
          device.platform === "android"
            ? fcmReady() && (await sendFcm(device.token, device.payload))
            : apnsReady() && (await sendApns(device.token, device.payload, "api.push.apple.com"));
        if (ok) sent += 1;
      } catch {
        // A single device should not stop the rest.
      }
    }),
  );
  return sent;
}
