"use client";

import { ArrowUp, Check, Download, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { useAccount } from "@/components/account-session";
import { useI18n } from "@/i18n/language";
import { CellPicker } from "@/components/cell-picker";
import { Button } from "@/components/ui/button";
import { anilistIdFromCover, isAnimeCoverUrl, type AnilistWork } from "@/lib/anilist";
import { CELL_COUNT, cellDescription } from "@/lib/board";
import { editionFor, LATEST_EVENT_YEAR } from "@/data/event-years";
import { OTHER_EDITORIAL, PUBLISHERS, isPublisher, publisherLogo } from "@/data/publishers";
import { blobAsImage, blobToDataUrl, fileToCover } from "@/lib/covers";
import { scoreBoard } from "@/lib/score";
import { loadBoard, saveBoard, type CoverSource } from "@/lib/storage";

type Slot = { url: string; blob: Blob } | null;

function emptySlots(): Slot[] {
  return Array.from({ length: CELL_COUNT }, () => null);
}

function emptyTitles(): string[] {
  return Array.from({ length: CELL_COUNT }, () => "");
}

function emptyEditorials(): string[] {
  return Array.from({ length: CELL_COUNT }, () => "");
}

function emptyFlags(): boolean[] {
  return Array.from({ length: CELL_COUNT }, () => false);
}

function emptySources(): CoverSource[] {
  return Array.from({ length: CELL_COUNT }, () => null);
}

async function coverBlob(coverUrl: string): Promise<Blob | null> {
  try {
    const response = await fetch(`/api/cover?url=${encodeURIComponent(coverUrl)}`);
    if (!response.ok) return null;
    const downloaded = await response.blob();
    return fileToCover(new File([downloaded], "anilist.jpg", { type: downloaded.type || "image/jpeg" }));
  } catch {
    return null;
  }
}

function customEditorialFlags(values: string[]): boolean[] {
  return values.map((value) => value !== "" && !isPublisher(value));
}

function syncCloneFields(source: HTMLElement, clone: HTMLElement) {
  const from = source.querySelectorAll("input, textarea, select");
  const to = clone.querySelectorAll("input, textarea, select");
  from.forEach((field, index) => {
    const copy = to[index];
    if (field instanceof HTMLInputElement && copy instanceof HTMLInputElement) {
      copy.value = field.value;
      copy.checked = field.checked;
      return;
    }
    if (field instanceof HTMLTextAreaElement && copy instanceof HTMLTextAreaElement) {
      copy.value = field.value;
      return;
    }
    if (field instanceof HTMLSelectElement && copy instanceof HTMLSelectElement) {
      copy.value = field.value;
    }
  });
}

function EditorialBand({ name, correct }: { name: string; correct: boolean }) {
  const logo = publisherLogo(name);
  const [failed, setFailed] = useState(false);
  const large = name === "Sekai Editorial" || name === "Ivrea" || name === "Satori Ediciones";
  const fill = name === "Ediciones Tomodomo";
  const larger =
    name === "Devir Manga" ||
    name === "Kibook Ediciones" ||
    name === "Norma Editorial" ||
    name === "Ooso Còmic" ||
    name === "Pika Ediciones" ||
    name === "Panini Manga" ||
    name === "Milky Way Ediciones";
  return (
    <span className={correct ? "editorial-band editorial-band-correct" : "editorial-band"}>
      {logo && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={
            fill
              ? "editorial-logo editorial-logo-fill"
              : larger
                ? "editorial-logo editorial-logo-xl"
                : large
                  ? "editorial-logo editorial-logo-lg"
                  : "editorial-logo"
          }
          src={logo}
          alt={name}
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{name}</span>
      )}
    </span>
  );
}

function Heart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#ff8eae"
        stroke="#ffffff"
        strokeWidth="1.2"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
    </svg>
  );
}

function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#ffff8e"
        stroke="#ffffff"
        strokeWidth="1.2"
        d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
      />
    </svg>
  );
}

export function BingoApp() {
  const year = LATEST_EVENT_YEAR;
  const edition = editionFor(year);
  const [slots, setSlots] = useState<Slot[]>(emptySlots);
  const [titles, setTitles] = useState<string[]>(emptyTitles);
  const [editorials, setEditorials] = useState<string[]>(emptyEditorials);
  const [sources, setSources] = useState<CoverSource[]>(emptySources);
  const [coverUrls, setCoverUrls] = useState<string[]>(emptyTitles);
  const [anilistIds, setAnilistIds] = useState<(number | null)[]>(() => Array.from({ length: CELL_COUNT }, () => null));
  const [otherEditorial, setOtherEditorial] = useState<boolean[]>(emptyFlags);
  const [keepStored, setKeepStored] = useState<boolean[]>(emptyFlags);
  const [showAnswers, setShowAnswers] = useState(true);
  const [score, setScore] = useState("");
  const [picker, setPicker] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [publishState, setPublishState] = useState<"idle" | "done">("idle");
  const { user, openAccount, ready: accountReady } = useAccount();
  const { t, te } = useI18n();
  const cellLabel = (index: number) => cellDescription(index, t);
  const [showTop, setShowTop] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<number | null>(null);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 160);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!accountReady) return;
    let cancelled = false;
    setHydrated(false);
    setSlots(emptySlots());
    setTitles(emptyTitles());
    setEditorials(emptyEditorials());
    setSources(emptySources());
    setCoverUrls(emptyTitles());
    setAnilistIds(Array.from({ length: CELL_COUNT }, () => null));
    loadBoard(year)
      .then(async ({ record, unreadable }) => {
        if (cancelled) return;
        let nextRecord = record;
        let nextUnreadable = unreadable;
        if (user) {
          const response = await fetch(`/api/board?year=${year}`);
          if (response.ok) {
            const data = (await response.json()) as {
              board?: {
                titles: string[];
                editorials: string[];
                sources: CoverSource[];
                coverUrls: string[];
                anilistIds: (number | null)[];
                score: string;
                updatedAt: string;
              } | null;
            };
            const remote = data.board;
            const localHasCells = Boolean(record?.titles?.some((title) => title.trim()) || record?.images.some(Boolean));
            const remoteNewer = Boolean(remote && (remote.updatedAt || "") >= (record?.updatedAt || ""));
            if (remote && (remoteNewer || !localHasCells)) {
              const images = emptySlots().map(() => null as Blob | null);
              const sources = emptySources();
              const coverUrls = emptyTitles();
              for (let index = 0; index < CELL_COUNT; index += 1) {
                const localImage = record?.images[index] ?? null;
                const localCustom = Boolean(localImage && record?.sources?.[index] !== "anilist");
                if (localCustom && localImage) {
                  images[index] = localImage;
                  sources[index] = "custom";
                  continue;
                }
                const coverUrl = remote.coverUrls[index] || record?.coverUrls?.[index] || "";
                if (coverUrl && !isAnimeCoverUrl(coverUrl)) {
                  const downloaded = await coverBlob(coverUrl);
                  if (downloaded) {
                    images[index] = downloaded;
                    sources[index] = "anilist";
                    coverUrls[index] = coverUrl;
                    continue;
                  }
                }
                if (localImage && !isAnimeCoverUrl(record?.coverUrls?.[index])) {
                  images[index] = localImage;
                  sources[index] = record?.sources?.[index] === "anilist" ? "anilist" : "custom";
                  coverUrls[index] = record?.coverUrls?.[index] || "";
                }
              }
              nextRecord = {
                images,
                score: remote.score || record?.score || "",
                titles: remote.titles,
                editorials: remote.editorials,
                sources,
                coverUrls,
                anilistIds: remote.anilistIds,
                updatedAt: remote.updatedAt,
              };
              nextUnreadable = emptyFlags();
            }
          }
        }
        if (cancelled) return;
        if (nextRecord) {
          const images = nextRecord.images.slice();
          const coverUrls = (nextRecord.coverUrls ?? emptyTitles()).slice();
          nextRecord.titles?.forEach((title, index) => {
            if (!title.trim() || !isAnimeCoverUrl(coverUrls[index])) return;
            images[index] = null;
            coverUrls[index] = "";
          });
          nextRecord = { ...nextRecord, images, coverUrls };
          const missing = nextRecord.titles
            ?.map((title, index) => ({ title: title.trim(), index }))
            .filter((item) => item.title && !nextRecord?.images[item.index]) ?? [];
          if (missing.length > 0) {
            try {
              const response = await fetch("/api/covers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ year, titles: missing.map((item) => item.title) }),
              });
              if (response.ok) {
                const data = (await response.json()) as {
                  works?: { title: string; coverUrl: string | null; anilistId: number | null }[];
                };
                const works = new Map(
                  (data.works ?? []).map((work) => [work.title.trim().toLocaleLowerCase("es"), work]),
                );
                const images = nextRecord.images.slice();
                const sources = (nextRecord.sources ?? emptySources()).slice();
                const coverUrls = (nextRecord.coverUrls ?? emptyTitles()).slice();
                const anilistIds = (nextRecord.anilistIds ?? Array.from({ length: CELL_COUNT }, () => null)).slice();
                for (const item of missing) {
                  const work = works.get(item.title.toLocaleLowerCase("es"));
                  if (!work?.coverUrl) continue;
                  const downloaded = await coverBlob(work.coverUrl);
                  if (!downloaded) continue;
                  images[item.index] = downloaded;
                  sources[item.index] = "anilist";
                  coverUrls[item.index] = work.coverUrl;
                  anilistIds[item.index] = work.anilistId;
                }
                nextRecord = { ...nextRecord, images, sources, coverUrls, anilistIds };
              }
            } catch {
              // Las portadas se pueden volver a buscar al abrir el cartón otra vez.
            }
          }
        }
        if (cancelled) return;
        if (nextRecord) {
          const next = emptySlots();
          const preserve = emptyFlags();
          nextRecord.images.forEach((blob, index) => {
            if (index >= CELL_COUNT) return;
            if (nextUnreadable[index]) {
              preserve[index] = true;
              return;
            }
            if (!blob) return;
            try {
              next[index] = { blob, url: URL.createObjectURL(blob) };
            } catch {
              preserve[index] = true;
            }
          });
          setSlots(next);
          setKeepStored(preserve);
          setScore(nextRecord.score ?? "");
          const storedTitles = emptyTitles();
          nextRecord.titles?.forEach((title, index) => {
            if (index < CELL_COUNT && typeof title === "string") storedTitles[index] = title;
          });
          setTitles(storedTitles);
          const storedEditorials = emptyEditorials();
          nextRecord.editorials?.forEach((editorial, index) => {
            if (index < CELL_COUNT && typeof editorial === "string") storedEditorials[index] = editorial;
          });
          setEditorials(storedEditorials);
          setOtherEditorial(customEditorialFlags(storedEditorials));
          const storedSources = emptySources();
          nextRecord.sources?.forEach((source, index) => {
            if (index < CELL_COUNT && (source === "anilist" || source === "custom")) storedSources[index] = source;
          });
          nextRecord.images.forEach((blob, index) => {
            if (index < CELL_COUNT && blob && !storedSources[index]) storedSources[index] = "custom";
          });
          setSources(storedSources);
          const storedCoverUrls = emptyTitles();
          nextRecord.coverUrls?.forEach((coverUrl, index) => {
            if (index < CELL_COUNT && typeof coverUrl === "string") storedCoverUrls[index] = coverUrl;
          });
          setCoverUrls(storedCoverUrls);
          const storedAnilistIds = Array.from({ length: CELL_COUNT }, () => null as number | null);
          nextRecord.anilistIds?.forEach((anilistId, index) => {
            if (index < CELL_COUNT && typeof anilistId === "number") storedAnilistIds[index] = anilistId;
          });
          setAnilistIds(storedAnilistIds);
          if (preserve.some(Boolean)) {
            setNotice(
              t("bingo.photosFailed"),
            );
          }
        }
        setHydrated(true);
      })
      .catch(() => {
        if (cancelled) return;
        setNotice(t("bingo.loadFailed"));
      });

    return () => {
      cancelled = true;
      slotsRef.current.forEach((slot) => {
        if (slot) URL.revokeObjectURL(slot.url);
      });
    };
  }, [accountReady, t, year, user]);

  useEffect(() => {
    if (!hydrated || !accountReady) return;
    const timeout = window.setTimeout(() => {
      const updatedAt = new Date().toISOString();
      saveBoard(
        {
          images: slots.map((slot) => slot?.blob ?? null),
          score,
          titles,
          editorials,
          sources,
          coverUrls,
          anilistIds,
          updatedAt,
        },
        keepStored,
        year,
      ).catch(() => {
        setNotice(t("bingo.saveFailed"));
      });
      if (!user) return;
      void fetch("/api/board", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          titles,
          editorials,
          sources: sources.map((source) => (source === "anilist" ? "anilist" : null)),
          coverUrls: coverUrls.map((coverUrl, index) => (sources[index] === "anilist" ? coverUrl : "")),
          anilistIds: anilistIds.map((anilistId, index) => (sources[index] === "anilist" ? anilistId : null)),
          score,
          updatedAt,
        }),
      });
    }, 1500);
    return () => window.clearTimeout(timeout);
  }, [slots, score, titles, editorials, sources, coverUrls, anilistIds, keepStored, hydrated, accountReady, t, year, user]);

  function replaceSlot(index: number, blob: Blob, source: CoverSource) {
    setSlots((current) => {
      const next = current.slice();
      const previous = next[index];
      if (previous) URL.revokeObjectURL(previous.url);
      next[index] = { blob, url: URL.createObjectURL(blob) };
      return next;
    });
    setKeepStored((current) => {
      const next = current.slice();
      next[index] = false;
      return next;
    });
    setSources((current) => {
      const next = current.slice();
      next[index] = source;
      return next;
    });
    if (source !== "anilist") {
      setCoverUrls((current) => {
        const next = current.slice();
        next[index] = "";
        return next;
      });
      setAnilistIds((current) => {
        const next = current.slice();
        next[index] = null;
        return next;
      });
    }
    setNotice(null);
  }

  async function putFile(index: number, file: File) {
    try {
      const blob = await fileToCover(file);
      replaceSlot(index, blob, "custom");
    } catch (error) {
      setNotice(error instanceof Error ? te(error.message) : t("bingo.photoFailed"));
    }
  }

  function openPicker(index: number) {
    setPicker(index);
  }

  function openGallery(index: number) {
    targetRef.current = index;
    const input = fileRef.current;
    if (!input) return;
    input.value = "";
    input.click();
  }

  async function applyAnilistWork(index: number, work: AnilistWork) {
    const response = await fetch(`/api/cover?url=${encodeURIComponent(work.coverUrl)}`);
    if (!response.ok) throw new Error(t("bingo.coverDownloadFailed"));
    const downloaded = await response.blob();
    const file = new File([downloaded], "anilist.jpg", {
      type: downloaded.type || "image/jpeg",
    });
    const blob = await fileToCover(file);
    replaceSlot(index, blob, "anilist");
    setTitles((current) => {
      const next = current.slice();
      next[index] = work.title;
      return next;
    });
    setCoverUrls((current) => {
      const next = current.slice();
      next[index] = work.coverUrl;
      return next;
    });
    setAnilistIds((current) => {
      const next = current.slice();
      next[index] = work.id;
      return next;
    });
  }

  function clearCell(index: number) {
    setSlots((current) => {
      const next = current.slice();
      const previous = next[index];
      if (previous) URL.revokeObjectURL(previous.url);
      next[index] = null;
      return next;
    });
    setKeepStored((current) => {
      const next = current.slice();
      next[index] = false;
      return next;
    });
    setSources((current) => {
      const next = current.slice();
      next[index] = null;
      return next;
    });
    setCoverUrls((current) => {
      const next = current.slice();
      next[index] = "";
      return next;
    });
    setAnilistIds((current) => {
      const next = current.slice();
      next[index] = null;
      return next;
    });
  }

  function markedWorks() {
    return titles.flatMap((title, index) => {
      const clean = title.trim();
      if (!clean) return [];
      return [{ title: clean, id: anilistIds[index] ?? anilistIdFromCover(coverUrls[index]) }];
    });
  }

  async function copyList(withId: boolean) {
    const works = markedWorks();
    if (works.length === 0) {
      setNotice(t("bingo.copyNeedTitle"));
      return;
    }
    const text = works
      .map((work, index) =>
        withId && work.id ? `${index + 1}. ${work.title} | ${work.id}` : `${index + 1}. ${work.title}`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setNotice(withId ? t("bingo.copiedIds") : t("bingo.copied"));
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand("copy");
      area.remove();
      setNotice(copied ? (withId ? t("bingo.copiedIds") : t("bingo.copied")) : t("bingo.copyFailed"));
    }
  }

  function clearAll() {
    setSlots((current) => {
      current.forEach((slot) => {
        if (slot) URL.revokeObjectURL(slot.url);
      });
      return emptySlots();
    });
    setTitles(emptyTitles());
    setEditorials(emptyEditorials());
    setOtherEditorial(emptyFlags());
    setKeepStored(emptyFlags());
    setSources(emptySources());
    setCoverUrls(emptyTitles());
    setAnilistIds(Array.from({ length: CELL_COUNT }, () => null));
  }

  function chooseEditorial(index: number, choice: string) {
    if (choice === OTHER_EDITORIAL) {
      setOtherEditorial((current) => {
        const next = current.slice();
        next[index] = true;
        return next;
      });
      setEditorials((current) => {
        const next = current.slice();
        if (isPublisher(next[index] ?? "")) next[index] = "";
        return next;
      });
      return;
    }
    setOtherEditorial((current) => {
      const next = current.slice();
      next[index] = false;
      return next;
    });
    setEditorials((current) => {
      const next = current.slice();
      next[index] = choice;
      return next;
    });
  }

  useEffect(() => {
    setPublishState("idle");
  }, [slots, titles, editorials, sources, year]);

  async function publishFeed() {
    if (!slots.every(Boolean) || titles.some((title) => !title.trim())) {
      setNotice(t("bingo.titlesPublish"));
      return;
    }
    if (sources.some((source) => source === "custom")) {
      setNotice(t("bingo.customPublish"));
      return;
    }
    if (!user) {
      openAccount(t("bingo.signInPublish"));
      return;
    }
    setNotice(null);
    const response = await fetch("/api/feed/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, titles, editorials, sources, coverUrls, anilistIds }),
    });
    const data = (await response.json()) as { error?: string };
    if (response.status === 401) {
      openAccount(t("bingo.signInPublish"));
      return;
    }
    if (!response.ok) {
      setNotice(data.error ? te(data.error) : t("bingo.publishFailed"));
      return;
    }
    setPublishState("done");
  }

  async function exportCard() {
    const includeTitles = titles.some((title) => title.trim() !== "");
    const source = includeTitles ? layoutRef.current : sheetRef.current;
    if (!source) return;
    flushSync(() => setExporting(true));
    const host = document.createElement("div");
    host.className = "export-stage";
    host.setAttribute("aria-hidden", "true");
    const node = source.cloneNode(true) as HTMLElement;
    syncCloneFields(source, node);
    const box = source.getBoundingClientRect();
    node.style.width = `${includeTitles ? 1280 : box.width}px`;
    node.classList.add("is-exporting");
    if (includeTitles) {
      node.classList.add("has-titles");
      node.querySelector(".sheet")?.classList.add("is-exporting");
    }
    host.appendChild(node);
    document.body.appendChild(host);
    setNotice(null);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      const covers = new Map<string, Blob>();
      slots.forEach((slot) => {
        if (slot) covers.set(slot.url, slot.blob);
      });
      await Promise.all(
        [...node.querySelectorAll("img")].map((image) =>
          image.decode().catch(() => undefined),
        ),
      );
      const { domToBlob } = await import("modern-screenshot");
      const blob = await domToBlob(node, {
        scale: 3,
        backgroundColor: includeTitles ? "#c2e3f2" : "#d4f2fb",
        style: {
          position: "relative",
          left: "0px",
          top: "0px",
          opacity: "1",
          transform: "none",
        },
        fetchFn: async (url) => {
          const cover = covers.get(url);
          if (!cover) return false;
          return blobToDataUrl(await blobAsImage(cover));
        },
      });
      if (!blob) throw new Error("export vacía");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bingo-barcelona.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setNotice(t("bingo.exportFailed"));
    } finally {
      host.remove();
      setExporting(false);
    }
  }

  const verdicts = scoreBoard(titles, editorials, edition.licenses, edition.rules);
  const shownScore = showAnswers ? String(verdicts.total) : score;
  const bingoFull =
    slots.length === CELL_COUNT &&
    titles.length === CELL_COUNT &&
    slots.every(Boolean) &&
    titles.every((title) => title.trim() !== "");

  return (
    <main className="bingo-page">
      <div className="bingo-column">
        <header className="intro">
          <h1>{t("bingo.title")}</h1>
        </header>

        <div className="toolbar">
          <Button
            type="button"
            className="tool-btn tool-btn-primary"
            onClick={exportCard}
            disabled={exporting}
          >
            <Download />
            {exporting ? t("bingo.exporting") : t("bingo.export")}
          </Button>
          <Button
            type="button"
            className={publishState === "done" ? "tool-btn publish-feed is-done" : "tool-btn tool-btn-primary"}
            disabled={!bingoFull && publishState !== "done"}
            onClick={() => {
              if (publishState !== "done") void publishFeed();
            }}
          >
            {publishState === "done" ? <Check /> : <Upload />}
            {publishState === "done" ? t("bingo.uploaded") : t("bingo.upload")}
          </Button>
          <Button type="button" variant="outline" className="tool-btn tool-btn-quiet" onClick={clearAll}>
            <Trash2 />
            {t("bingo.clear")}
          </Button>
        </div>

        {notice ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}

        <div ref={layoutRef} className="board-layout">
        <div className="sheet-shadow">
          <article
            ref={sheetRef}
            className="sheet"
            aria-label={t("bingo.sheet")}
          >
            <header className="sheet-header">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="bingo-logo" src="/bingo-barcelona-logo.png" alt="Bingo Barcelona" />
            </header>

            <div className="grid5">
              {slots.map((slot, index) => {
                const red = edition.rules.redCells.includes(index);
                const heart = edition.rules.heartCells.includes(index);
                const star = index === edition.rules.starCell;
                const filled = Boolean(slot);
                const editorial = red ? (editorials[index] ?? "") : "";
                const verdict = showAnswers ? verdicts.cells[index] : undefined;
                return (
                  <div
                    key={index}
                    className={[
                      "cell",
                      red ? "cell-red" : "",
                      verdict?.hit ? "cell-correct" : "",
                      dragIndex === index ? "cell-drop" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragIndex(index);
                    }}
                    onDragLeave={() => setDragIndex((current) => (current === index ? null : current))}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragIndex(null);
                      const file = event.dataTransfer.files?.[0];
                      if (file) void putFile(index, file);
                    }}
                  >
                    {slot ? (
                      // Blob URLs are local to this device; next/image cannot optimize them.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slot.url} alt="" draggable={false} />
                    ) : null}
                    <button
                      type="button"
                      className="cell-hit"
                      aria-label={
                        filled
                          ? t("bingo.changeCover", { cell: cellLabel(index) })
                          : t("bingo.addCover", { cell: cellLabel(index) })
                      }
                      onClick={() => openPicker(index)}
                    />
                    {editorial && filled ? (
                      <EditorialBand
                        key={`${index}-${editorial}`}
                        name={editorial}
                        correct={Boolean(verdict?.editorialHit)}
                      />
                    ) : null}
                    {heart ? <Heart className="mark" /> : null}
                    {star ? <Star className="mark" /> : null}
                    {!filled && !heart && !star ? (
                      <span className="add-hint" aria-hidden="true">
                        +
                      </span>
                    ) : null}
                    {filled ? (
                      <button
                        type="button"
                        className="cell-remove"
                        aria-label={t("bingo.removeCover", { cell: cellLabel(index) })}
                        onClick={() => clearCell(index)}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <footer className="legend">
              <div>
                <p className="legend-title">{t("bingo.points")}</p>
                <p>{t("bingo.redRule")}</p>
                <p>{t("bingo.lineRule")}</p>
              </div>
              <div>
                <p className="legend-mark">
                  <Heart className="legend-icon" />
                  {t("bingo.hearts")}
                </p>
                <p className="legend-mark">
                  <Star className="legend-icon star-icon" />
                  {t("bingo.star")}
                </p>
              </div>
              <p className="hash">
                #BINGObcn{String(year).slice(2)}
                {user ? t("bingo.hashBy", { username: user.username }) : ""}
                {exporting ? <span className="hash-invite">{t("bingo.invite")}</span> : null}
              </p>
              <label className="score-line">
                {t("bingo.score")}
                <input
                  value={shownScore}
                  readOnly={showAnswers}
                  onChange={(event) => {
                    if (!showAnswers) setScore(event.target.value);
                  }}
                  inputMode="decimal"
                  maxLength={12}
                  aria-label={t("bingo.scoreLabel")}
                />
              </label>
            </footer>
          </article>
        </div>

        <div className="answers-bar">
          <label className="answers-switch">
            <input
              type="checkbox"
              checked={showAnswers}
              onChange={(event) => setShowAnswers(event.target.checked)}
            />
            <span>{t("bingo.answers")}</span>
          </label>
          <div className="answers-copy">
            <Button type="button" variant="outline" onClick={() => void copyList(false)}>
              {t("bingo.copyList")}
            </Button>
            <Button type="button" variant="outline" onClick={() => void copyList(true)}>
              {t("bingo.copyIds")}
            </Button>
          </div>
        </div>

        <section className="titles" aria-label={t("bingo.titlesLabel")}>
          <header className="export-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="bingo-logo" src="/bingo-barcelona-logo.png" alt="Bingo Barcelona" />
          </header>
          <h2>{t("bingo.titles")}</h2>
          <ol>
            {titles.map((title, index) => {
              const red = edition.rules.redCells.includes(index);
              return (
              <li
                key={index}
                className={[
                  "title-row",
                  red ? "title-row-red" : "",
                  index > 0 && index % 5 === 0 ? "group-start" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="title-num">{index + 1}</span>
                <div className="title-field">
                  <input
                    className="title-input"
                    value={title}
                    maxLength={80}
                    autoComplete="off"
                    aria-label={t("bingo.titleOf", { n: index + 1 })}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTitles((current) => {
                        const next = current.slice();
                        next[index] = value;
                        return next;
                      });
                    }}
                  />
                  <span className="title-text">
                    {title.trim()}
                    {red && editorials[index]?.trim() ? (
                      <span className="editorial-export"> {editorials[index].trim()}</span>
                    ) : null}
                    {edition.rules.heartCells.includes(index) ? <Heart className="title-mark" /> : null}
                    {index === edition.rules.starCell ? <Star className="title-mark" /> : null}
                  </span>
                  {red ? (
                    <>
                      <select
                        className="editorial-input"
                        aria-label={t("bingo.editorialOf", { n: index + 1 })}
                        value={
                          otherEditorial[index] ||
                          ((editorials[index] ?? "") !== "" && !isPublisher(editorials[index] ?? ""))
                            ? OTHER_EDITORIAL
                            : (editorials[index] ?? "")
                        }
                        onChange={(event) => chooseEditorial(index, event.target.value)}
                      >
                        <option value="">{t("bingo.editorial")}</option>
                        {PUBLISHERS.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                        <option value={OTHER_EDITORIAL}>{t("bingo.other")}</option>
                      </select>
                      {otherEditorial[index] ||
                      ((editorials[index] ?? "") !== "" && !isPublisher(editorials[index] ?? "")) ? (
                        <input
                          className="editorial-input editorial-other"
                          value={editorials[index] ?? ""}
                          maxLength={60}
                          autoComplete="off"
                          aria-label={t("bingo.otherOf", { n: index + 1 })}
                          onChange={(event) => {
                            const value = event.target.value;
                            setEditorials((current) => {
                              const next = current.slice();
                              next[index] = value;
                              return next;
                            });
                          }}
                        />
                      ) : null}
                    </>
                  ) : null}
                </div>
              </li>
              );
            })}
          </ol>
          <footer className="export-legend">
            <div className="export-legend-side">
              <p>{t("bingo.points")}</p>
              <p>{t("bingo.redRule")}</p>
              <p>{t("bingo.lineRule")}</p>
            </div>
            <div className="export-legend-side">
              <p className="legend-mark">
                <Heart className="legend-icon" />
                {t("bingo.hearts")}
              </p>
              <p className="legend-mark">
                <Star className="legend-icon star-icon" />
                {t("bingo.star")}
              </p>
              <p className="export-score">{t("bingo.score")}{shownScore ? ` ${shownScore}` : ""}</p>
            </div>
            <p className="export-hash">
              #BINGObcn{String(year).slice(2)}
              {user ? t("bingo.hashBy", { username: user.username }) : ""}
              <span className="hash-invite">{t("bingo.invite")}</span>
            </p>
          </footer>
        </section>
        </div>

      </div>

      {picker != null ? (
        <CellPicker
          cellNumber={picker + 1}
          onClose={() => setPicker(null)}
          onPickFile={() => openGallery(picker)}
          onPickWork={(work) => applyAnilistWork(picker, work)}
        />
      ) : null}

      {showTop ? (
        <button type="button" className="to-top" aria-label={t("bingo.backToTop")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <ArrowUp />
        </button>
      ) : null}

      <input
        ref={fileRef}
        className="file-input"
        type="file"
        accept="image/*"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const index = targetRef.current;
          if (file && index != null) void putFile(index, file);
        }}
      />
    </main>
  );
}
