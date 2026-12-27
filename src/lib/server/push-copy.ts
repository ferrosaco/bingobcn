import { translate, type Lang } from "@/i18n/translate";

export function followPushBody(username: string, lang: Lang = "es") {
  return `@${username} ${translate(lang, "notify.follows")}`;
}

export function likePushBody(username: string, targetType: "board" | "post", lang: Lang = "es") {
  return translate(lang, targetType === "post" ? "notify.likedList" : "notify.likedBingo", { username });
}

export function hitPushBody(username: string, titles: string[], lang: Lang = "es") {
  if (titles.length <= 1) return translate(lang, "push.hitOne", { username, title: titles[0] ?? "" });
  return translate(lang, "push.hitMany", { username, title: titles[0] ?? "", count: titles.length - 1 });
}

export function ownHitPushBody(titles: string[], lang: Lang = "es") {
  if (titles.length <= 1) return translate(lang, "push.ownHitOne", { title: titles[0] ?? "" });
  return translate(lang, "push.ownHitMany", { title: titles[0] ?? "", count: titles.length - 1 });
}

export function announcePushBody(editorial: string, lang: Lang = "es") {
  return translate(lang, "feed.announced", { editorial });
}

export function newLicensePushTitle(lang: Lang = "es") {
  return translate(lang, "push.newLicense");
}

export const PUSH_TITLE = "Bingo Barcelona";
