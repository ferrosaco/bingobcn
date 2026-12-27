"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ERROR_KEYS, LANGS, isLang, translate, type Lang, type MessageKey } from "@/i18n/translate";

export { LANGS, type Lang, type MessageKey };

const STORAGE = "bingo-lang";

type LanguageContextValue = {
  lang: Lang;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  te: (message: string) => string;
  setLang: (lang: Lang) => void;
  openLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useI18n() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("Language is not available.");
  return value;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE);
    if (isLang(saved)) setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    window.localStorage.setItem(STORAGE, lang);
    document.cookie = `${STORAGE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    setOpen(false);
    void fetch("/api/account/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: next }),
    });
  }, []);

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  );

  const te = useCallback(
    (message: string) => {
      const key = ERROR_KEYS[message];
      return key ? translate(lang, key) : message;
    },
    [lang],
  );

  const openLanguage = useCallback(() => setOpen(true), []);

  const value = useMemo(
    () => ({ lang, t, te, setLang, openLanguage }),
    [lang, t, te, setLang, openLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="account-dialog language-dialog">
          <DialogHeader>
            <DialogTitle>{t("lang.title")}</DialogTitle>
            <DialogDescription className="sr-only">{t("lang.choose")}</DialogDescription>
          </DialogHeader>
          <div className="language-list">
            {LANGS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === lang ? "language-option is-active" : "language-option"}
                aria-pressed={item.id === lang}
                onClick={() => setLang(item.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.flag} alt="" />
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </LanguageContext.Provider>
  );
}

export function RichText({
  text,
  slots,
}: {
  text: string;
  slots: Record<string, React.ReactNode>;
}) {
  const parts = text.split(/(\{\w+\})/g);
  return (
    <>
      {parts.map((part, index) => {
        const match = /^\{(\w+)\}$/.exec(part);
        if (match && match[1] in slots) return <span key={index}>{slots[match[1]]}</span>;
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}
