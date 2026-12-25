"use client";

import { EVENT_YEARS, type EventYear } from "@/data/event-years";

export function YearSwitch({
  year,
  onChange,
  label,
}: {
  year: EventYear;
  onChange: (year: EventYear) => void;
  label: string;
}) {
  return (
    <div className="year-switch" role="tablist" aria-label={label}>
      {[...EVENT_YEARS].reverse().map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={item === year}
          className={item === year ? "year-switch-btn is-active" : "year-switch-btn"}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
