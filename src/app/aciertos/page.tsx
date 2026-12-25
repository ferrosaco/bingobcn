"use client";

import { useState } from "react";

import { HitsGallery } from "@/components/hits-gallery";
import { YearSwitch } from "@/components/year-switch";
import { LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";

export default function AciertosPage() {
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Aciertos</h1>
          <p>Licencias anunciadas. Por defecto se muestra el año más reciente.</p>
          <YearSwitch year={year} onChange={setYear} label="Año de los aciertos" />
        </header>
        <HitsGallery year={year} />
      </div>
    </main>
  );
}
