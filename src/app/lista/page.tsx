"use client";

import { useState } from "react";

import { Wishlist } from "@/components/wishlist";
import { YearSwitch } from "@/components/year-switch";
import { LATEST_EVENT_YEAR, type EventYear } from "@/data/event-years";
import { useI18n } from "@/i18n/language";

export default function ListaPage() {
  const { t } = useI18n();
  const [year, setYear] = useState<EventYear>(LATEST_EVENT_YEAR);
  return (
    <main className="bingo-page">
      <div className="page-column">
        <header className="intro">
          <h1>{t("list.title")}</h1>
          <YearSwitch year={year} onChange={setYear} label={t("list.year")} />
        </header>
        <Wishlist year={year} />
      </div>
    </main>
  );
}
