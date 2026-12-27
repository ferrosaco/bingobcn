const ANILIST_HOST = "https://s4.anilist.co/";

export function mediumCoverUrl(url: string): string {
  return url
    .replace("/media/manga/cover/extraLarge/", "/media/manga/cover/medium/")
    .replace("/media/manga/cover/large/", "/media/manga/cover/medium/")
    .replace("/media/anime/cover/extraLarge/", "/media/anime/cover/medium/")
    .replace("/media/anime/cover/large/", "/media/anime/cover/medium/");
}

export function displayCoverUrl(url: string, size: "medium" | "large" = "medium"): string {
  if (url.startsWith("/") || url.startsWith("blob:") || url.startsWith("data:")) return url;
  if (!url.startsWith(ANILIST_HOST)) return url;
  return size === "medium" ? mediumCoverUrl(url) : url;
}

export function proxiedCoverUrl(url: string): string {
  if (url.startsWith("/") || url.startsWith("blob:") || url.startsWith("data:")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}
