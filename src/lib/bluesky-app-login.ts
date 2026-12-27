export const BLUESKY_HANDOFF_STORAGE = "bingo-bsky-handoff";
export const BLUESKY_HANDOFF_EVENT = "bingo-bsky-handoff";

export async function startAppBlueskyLogin(): Promise<string> {
  const response = await fetch("/api/auth/bluesky/start", { method: "POST" });
  const data = (await response.json()) as { handoff?: string; redirect?: string; error?: string };
  if (!response.ok || !data.handoff || !data.redirect) {
    throw new Error(data.error || "No se ha podido entrar con Bluesky.");
  }
  window.localStorage.setItem(BLUESKY_HANDOFF_STORAGE, data.handoff);
  window.dispatchEvent(new Event(BLUESKY_HANDOFF_EVENT));
  return data.redirect;
}
