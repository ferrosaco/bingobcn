import { requestLocalLock } from "@atproto/oauth-client";
import {
  NodeOAuthClient,
  type NodeSavedSessionStore,
  type NodeSavedStateStore,
} from "@atproto/oauth-client-node";
import { buildAtprotoLoopbackClientMetadata, type OAuthClientMetadataInput } from "@atproto/oauth-types";

import { kvDel, kvGet, kvSet } from "@/lib/server/store";

function kvStore<T>(prefix: string): {
  get: (key: string) => Promise<T | undefined>;
  set: (key: string, value: T) => Promise<void>;
  del: (key: string) => Promise<void>;
} {
  return {
    async get(key: string) {
      return (await kvGet<T>(`${prefix}${key}`)) ?? undefined;
    },
    async set(key: string, value: T) {
      await kvSet(`${prefix}${key}`, value, Date.now() + 1000 * 60 * 60 * 24 * 30);
    },
    async del(key: string) {
      await kvDel(`${prefix}${key}`);
    },
  };
}

const clients = new Map<string, NodeOAuthClient>();

export function blueskyMetadata(origin: string): OAuthClientMetadataInput {
  const redirect = `${origin}/api/auth/bluesky/callback`;
  if (!origin.startsWith("https://")) {
    return buildAtprotoLoopbackClientMetadata({ scope: "atproto", redirect_uris: [redirect] });
  }
  return {
    client_id: `${origin}/oauth/client-metadata.json`,
    client_name: "Bingo Barcelona",
    client_uri: origin,
    redirect_uris: [redirect],
    scope: "atproto",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    application_type: "web",
    token_endpoint_auth_method: "none",
    dpop_bound_access_tokens: true,
  };
}

export function blueskyClient(origin: string): NodeOAuthClient {
  const existing = clients.get(origin);
  if (existing) return existing;
  const client = new NodeOAuthClient({
    clientMetadata: blueskyMetadata(origin),
    responseMode: "query",
    stateStore: kvStore("bsky:state:") as NodeSavedStateStore,
    sessionStore: kvStore("bsky:session:") as NodeSavedSessionStore,
    requestLock: requestLocalLock,
    allowHttp: origin.startsWith("http://"),
  });
  clients.set(origin, client);
  return client;
}

export async function blueskyProfile(did: string): Promise<{ handle: string; name: string }> {
  try {
    const response = await fetch(
      `https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`,
    );
    if (!response.ok) return { handle: "", name: "" };
    const payload = (await response.json()) as { handle?: string; displayName?: string };
    return { handle: payload.handle || "", name: payload.displayName || "" };
  } catch {
    return { handle: "", name: "" };
  }
}
