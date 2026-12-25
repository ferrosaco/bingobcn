"use client";

import { useState } from "react";

import { Wishlist } from "@/components/wishlist";
import { YearSwitch } from "@/components/year-switch";
import { LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";

export default function ListaPage() {
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Mi lista</h1>
          <p>Marca las licencias que quieres. Si has entrado, la lista se comparte en el feed.</p>
          <YearSwitch year={year} onChange={setYear} label="Año de mi lista" />
        </header>
        <Wishlist year={year} />
      </div>
    </main>
  );
}
