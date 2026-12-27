"use client";

import { useState } from "react";

import { LicenseChart } from "@/components/license-chart";
import { LicenseTop } from "@/components/license-top";
import { LicenseTreemap } from "@/components/license-treemap";
import { YearSwitch } from "@/components/year-switch";
import { LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";
import { useI18n } from "@/i18n/language";

export default function StatsPage() {
  const { t } = useI18n();
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>{t("stats.title")}</h1>
          <YearSwitch year={year} onChange={setYear} label={t("stats.year")} />
        </header>
        <div className="license-panel">
          <LicenseTreemap year={year} />
          <LicenseChart />
          {year === 2027 ? <LicenseTop year={year} /> : null}
        </div>
      </div>
    </main>
  );
}
