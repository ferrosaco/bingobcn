export function blueskyHandleName(username: string): string | null {
  const match = username.trim().toLocaleLowerCase("es").match(/^(.*)\.[^.]+\.social$/);
  const name = match?.[1]?.trim() ?? "";
  return name || null;
}

export function blueskyProfileUrl(username: string): string | null {
  return blueskyHandleName(username) ? `https://bsky.app/profile/${username.trim().toLocaleLowerCase("es")}` : null;
}

export function isManualSocialUsername(username: string): boolean {
  return username.trim().toLocaleLowerCase("es").endsWith(".social");
}
