"use client";

import { useState } from "react";

import { LicenseChart } from "@/components/license-chart";
import { LicenseTreemap } from "@/components/license-treemap";
import { YearSwitch } from "@/components/year-switch";
import { LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";

export default function StatsPage() {
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>Stats</h1>
          <p>Licencias por editorial. El gráfico junta todos los años.</p>
          <YearSwitch year={year} onChange={setYear} label="Año del treemap" />
        </header>
        <div className="license-panel">
          <LicenseTreemap year={year} />
          <LicenseChart />
        </div>
      </div>
    </main>
  );
}
