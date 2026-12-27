import { randomBytes } from "node:crypto";

import { kvDel, kvGet, kvSet } from "@/lib/server/store";

const TTL_MS = 15 * 60 * 1000;

export const BLUESKY_HANDOFF_COOKIE = "bingo_bsky_handoff";

export type BlueskyHandoff = {
  status: "pending" | "ready" | "error";
  token?: string;
  created?: boolean;
};

export function isBlueskyHandoff(id: string | null | undefined): id is string {
  return Boolean(id && /^[a-f0-9]{48}$/.test(id));
}

function handoffKey(id: string) {
  return `bsky:app-handoff:${id}`;
}

export function handoffCookie(id: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${BLUESKY_HANDOFF_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=900${secure}`;
}

export function clearHandoffCookie(): string {
  return `${BLUESKY_HANDOFF_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function handoffFromRequest(request: Request): string {
  const url = new URL(request.url);
  const query = url.searchParams.get("id") ?? "";
  if (isBlueskyHandoff(query)) return query;
  const cookie = request.headers.get("cookie") ?? "";
  const match = new RegExp(`(?:^|;\\s*)${BLUESKY_HANDOFF_COOKIE}=([^;]+)`).exec(cookie);
  const value = match?.[1] ? decodeURIComponent(match[1]) : "";
  return isBlueskyHandoff(value) ? value : "";
}

export async function createBlueskyHandoff(): Promise<string> {
  const id = randomBytes(24).toString("hex");
  await kvSet(handoffKey(id), { status: "pending" } satisfies BlueskyHandoff, Date.now() + TTL_MS);
  return id;
}

export async function readBlueskyHandoff(id: string): Promise<BlueskyHandoff | null> {
  if (!isBlueskyHandoff(id)) return null;
  return kvGet<BlueskyHandoff>(handoffKey(id));
}

export async function finishBlueskyHandoff(
  id: string | null | undefined,
  result: { token: string; created: boolean } | { error: true },
): Promise<void> {
  if (!isBlueskyHandoff(id)) return;
  const saved = await readBlueskyHandoff(id);
  if (!saved) return;
  const expiresAt = Date.now() + TTL_MS;
  if ("error" in result) {
    await kvSet(handoffKey(id), { status: "error" } satisfies BlueskyHandoff, expiresAt);
    return;
  }
  await kvSet(
    handoffKey(id),
    { status: "ready", token: result.token, created: result.created } satisfies BlueskyHandoff,
    expiresAt,
  );
}

export async function takeBlueskyHandoff(id: string): Promise<BlueskyHandoff | null> {
  const saved = await readBlueskyHandoff(id);
  if (!saved || saved.status !== "ready" || !saved.token) return saved;
  await kvDel(handoffKey(id));
  return saved;
}
