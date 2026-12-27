import es from "@/i18n/es.json";

function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

export function followPushBody(username: string) {
  return `@${username} ${es["notify.follows"]}`;
}

export function likePushBody(username: string, targetType: "board" | "post") {
  return fill(targetType === "post" ? es["notify.likedList"] : es["notify.likedBingo"], { username });
}

export function hitPushBody(username: string, titles: string[]) {
  if (titles.length <= 1) return fill(es["push.hitOne"], { username, title: titles[0] ?? "" });
  return fill(es["push.hitMany"], { username, title: titles[0] ?? "", count: titles.length - 1 });
}

export function ownHitPushBody(titles: string[]) {
  if (titles.length <= 1) return fill(es["push.ownHitOne"], { title: titles[0] ?? "" });
  return fill(es["push.ownHitMany"], { title: titles[0] ?? "", count: titles.length - 1 });
}

export function announcePushBody(editorial: string) {
  return fill(es["feed.announced"], { editorial });
}

export const PUSH_TITLE = "Bingo Barcelona";
