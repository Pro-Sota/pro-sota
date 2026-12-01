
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

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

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
  const weeks = useMemo(() => {
    const result: Date[][] = [];

    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(calendarDays.slice(i, i + 7));
    }

    return result;
  }, [calendarDays]);

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
      <div className="grid grid-cols-7 border-b border-black/[0.06] bg-[#F7F7F5]">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="border-r border-black/[0.06] px-1 py-3 text-center text-[9px] font-semibold uppercase text-black/40 last:border-r-0 sm:text-[11px]"
          >
            <span className="sm:hidden">{day.charAt(0)}</span>
            <span className="hidden sm:inline">{day}</span>
          </div>
        ))}
      </div>

      {weeks.map((week) => (
        <div
          key={dateKey(week[0])}
          className="grid grid-cols-7 border-b border-black/[0.06] last:border-b-0"
        >
          {week.map((date) => {
            const key = dateKey(date);
            const dailyEvents = eventsByDate.get(key) ?? [];

            return (
              <div key={key} className="min-w-0">
                <CalendarDay
                  date={date}
                  currentDate={currentDate}
                  todayKey={todayKey}
                  selectedDate={selectedDate}
                  events={dailyEvents}
                  onSelectDate={onSelectDate}
                  onSelectEvent={onSelectEvent}
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
