"use client";

import { useMemo } from "react";

import type { CalendarEvent } from "../types";
import CalendarDay from "./calendar_day";

type Props = {
  calendarDays: Date[];
  currentDate: Date;
  todayKey: string;
  selectedDate: string | null;
  eventsByDate: Map<string, CalendarEvent[]>;
  onSelectDate: (date: string) => void;
  onSelectEvent?: (event: CalendarEvent) => void;
};

const WEEKDAYS = [
  { short: "Seg", long: "Segunda" },
  { short: "Ter", long: "Terça" },
  { short: "Qua", long: "Quarta" },
  { short: "Qui", long: "Quinta" },
  { short: "Sex", long: "Sexta" },
  { short: "Sáb", long: "Sábado" },
  { short: "Dom", long: "Domingo" },
];

const EMPTY_EVENTS: CalendarEvent[] = [];

function dateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

export default function MonthView({
  calendarDays,
  currentDate,
  todayKey,
  selectedDate,
  eventsByDate,
  onSelectDate,
  onSelectEvent,
}: Props) {
  // Group days into weeks and compute keys once, not on every render.
  const weeks = useMemo(() => {
    const result: { key: string; date: Date }[][] = [];

    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(
        calendarDays.slice(i, i + 7).map((date) => ({
          key: dateKey(date),
          date,
        })),
      );
    }

    return result;
  }, [calendarDays]);

  const currentMonth = currentDate.getMonth();

  return (
    <div
      role="grid"
      aria-label="Calendário mensal"
      className="min-w-0 overflow-hidden rounded-2xl border border-black/[0.06] bg-white"
    >
      {/* Weekday header. gap-px over a tinted background draws single, even dividers. */}
      <div
        role="row"
        className="grid grid-cols-7 gap-px border-b border-black/[0.06] bg-black/[0.06]"
      >
        {WEEKDAYS.map((day, index) => {
          const isWeekend = index >= 5;

          return (
            <div
              key={day.short}
              role="columnheader"
              aria-label={day.long}
              className={`bg-[#F7F7F5] px-1 py-2.5 text-center text-[11px] font-medium sm:py-3 sm:text-xs ${
                isWeekend ? "text-black/35" : "text-black/55"
              }`}
            >
              <span className="md:hidden">{day.short}</span>
              <span className="hidden md:inline">{day.long}</span>
            </div>
          );
        })}
      </div>

      {/* Weeks. Rows are `contents` so every cell shares one grid and one set of dividers. */}
      <div className="grid grid-cols-7 auto-rows-fr gap-px bg-black/[0.06]">
        {weeks.map((week) => (
          <div key={week[0].key} role="row" className="contents">
            {week.map(({ key, date }) => {
              const inMonth = date.getMonth() === currentMonth;

              return (
                <div
                  key={key}
                  role="gridcell"
                  aria-selected={selectedDate === key}
                  className={`min-h-[64px] min-w-0 sm:min-h-[96px] lg:min-h-[120px] [&>*]:h-full [&>*]:w-full ${
                    inMonth ? "bg-white" : "bg-[#FBFBFA]"
                  }`}
                >
                  <CalendarDay
                    date={date}
                    currentDate={currentDate}
                    todayKey={todayKey}
                    selectedDate={selectedDate}
                    events={eventsByDate.get(key) ?? EMPTY_EVENTS}
                    onSelectDate={onSelectDate}
                    onSelectEvent={onSelectEvent}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}