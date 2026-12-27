"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

import { HitsGallery } from "@/components/hits-gallery";
import { YearSwitch } from "@/components/year-switch";
import { isEventYear, LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";
import { useI18n } from "@/i18n/language";

export default function AciertosPage() {
  const { t } = useI18n();
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  const [focusEditorial, setFocusEditorial] = useState<string | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = Number(params.get("year"));
    if (isEventYear(requested)) setYear(requested);
    const editorial = params.get("editorial")?.trim();
    if (editorial) setFocusEditorial(editorial);
  }, []);

  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 160);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>{t("hits.title")}</h1>
          <YearSwitch year={year} onChange={setYear} label={t("hits.year")} />
        </header>
        <HitsGallery year={year} focusEditorial={focusEditorial} />
      </div>
      {showTop ? (
        <button type="button" className="to-top" aria-label={t("bingo.backToTop")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <ArrowUp />
        </button>
      ) : null}
    </main>
  );
}
