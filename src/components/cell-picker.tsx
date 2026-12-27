"use client";

import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n/language";
import { anilistIdFromText, mangaById, searchWorks, type AnilistWork } from "@/lib/anilist";
import type { MessageKey } from "@/i18n/translate";

const FORMAT_LABEL: Record<string, MessageKey | string> = {
  MANGA: "manga",
  NOVEL: "picker.novel",
  ONE_SHOT: "one-shot",
  TV: "anime",
  TV_SHORT: "anime",
  MOVIE: "picker.movie",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "picker.special",
};

function workDetail(work: AnilistWork, t: (key: MessageKey) => string): string {
  const raw = work.format ? FORMAT_LABEL[work.format] ?? work.format.toLowerCase() : "";
  const format = raw === "picker.novel" || raw === "picker.movie" || raw === "picker.special" ? t(raw) : raw;
  const romaji = work.romaji !== work.title ? work.romaji : "";
  return [romaji, format, work.year].filter(Boolean).join(" · ");
}

export function CellPicker({
  cellNumber,
  onClose,
  onPickFile,
  onPickWork,
}: {
  cellNumber: number;
  onClose: () => void;
  onPickFile: () => void;
  onPickWork: (work: AnilistWork) => Promise<void>;
}) {
  const { t, te } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AnilistWork[]>([]);
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  useEffect(() => {
    const text = query.trim();
    const id = anilistIdFromText(text);
    if (!id && text.length < 2) {
      setResults([]);
      setStatus("");
      return;
    }
    const current = ++requestId.current;
    const timeout = window.setTimeout(() => {
      setStatus(id ? t("picker.looking") : t("picker.searching"));
      const pending = id ? mangaById(id).then((work) => (work ? [work] : [])) : searchWorks(text);
      pending
        .then((works) => {
          if (current !== requestId.current) return;
          setResults(works);
          setStatus(
            works.length
              ? ""
              : id
                ? t("picker.noCover")
                : t("picker.noResults"),
          );
        })
        .catch((error: unknown) => {
          if (current !== requestId.current) return;
          setResults([]);
          setStatus(error instanceof Error ? te(error.message) : t("picker.searchFailed"));
        });
    }, id ? 200 : 400);
    return () => window.clearTimeout(timeout);
  }, [query, t, te]);

  async function choose(work: AnilistWork) {
    setBusyId(work.id);
    setStatus(t("picker.saving"));
    try {
      await onPickWork(work);
      dialogRef.current?.close();
    } catch (error) {
      setStatus(error instanceof Error ? te(error.message) : t("picker.useFailed"));
      setBusyId(null);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="picker"
      aria-labelledby="picker-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <form method="dialog" className="picker-head">
        <h2 id="picker-title">{t("picker.cell", { n: cellNumber })}</h2>
        <button type="submit" className="picker-close" aria-label={t("picker.close")}>
          ×
        </button>
      </form>
      <label className="picker-label">
        {t("picker.search")}
        <input
          autoFocus
          value={query}
          placeholder={t("picker.placeholder")}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {status ? <p className="picker-status">{status}</p> : null}
      {results.length ? (
        <ul className="picker-results">
          {results.map((work) => (
            <li key={work.id}>
              <button type="button" disabled={busyId !== null} onClick={() => void choose(work)}>
                {/* AniList covers are remote; next/image cannot use this host without config. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={work.coverUrl} alt="" />
                <span>
                  <strong>{work.title === "Sin título" ? t("anilist.untitled") : work.title}</strong>
                  <small>{workDetail(work, t)}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        className="picker-file"
        onClick={() => {
          onPickFile();
          dialogRef.current?.close();
        }}
      >
        {t("picker.gallery")}
      </button>
    </dialog>
  );
}
