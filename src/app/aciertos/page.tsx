"use client";

import { useEffect, useState } from "react";

import { HitsGallery } from "@/components/hits-gallery";
import { YearSwitch } from "@/components/year-switch";
import { isEventYear, LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";

export default function AciertosPage() {
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  const [focusEditorial, setFocusEditorial] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = Number(params.get("year"));
    if (isEventYear(requested)) setYear(requested);
    const editorial = params.get("editorial")?.trim();
    if (editorial) setFocusEditorial(editorial);
  }, []);

  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Aciertos</h1>
          <YearSwitch year={year} onChange={setYear} label="Año de los aciertos" />
        </header>
        <HitsGallery year={year} focusEditorial={focusEditorial} />
      </div>
    </main>
  );
}
