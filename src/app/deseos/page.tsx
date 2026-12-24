"use client";

import { useState } from "react";

import { Wishlist } from "@/components/wishlist";
import { YearSwitch } from "@/components/year-switch";
import { LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";

export default function DeseosPage() {
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Deseos</h1>
          <p>Marca las licencias que quieres. Por defecto se muestra el año más reciente.</p>
          <YearSwitch year={year} onChange={setYear} label="Año de la lista de deseos" />
        </header>
        <Wishlist year={year} />
      </div>
    </main>
  );
}
