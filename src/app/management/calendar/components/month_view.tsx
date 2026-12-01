"use client";

import { useMemo } from "react";

import type { CalendarEvent } from "../types";
import CalendarDay, { getEventStyle } from "./calendar_day";

type Props = {
  calendarDays: Date[];
  currentDate: Date;
  todayKey: string;
  selectedDate: string | null;
  eventsByDate: Map<string, CalendarEvent[]>;
  onSelectDate: (date: string) => void;
  onSelectEvent?: (event: CalendarEvent) => void;
};

type DayCell = { key: string; date: Date };

type RangeEvent = { event: CalendarEvent; start: string; end: string };

type Segment = {
  event: CalendarEvent;
  startCol: number;
  endCol: number;
  lane: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
};

type Week = {
  key: string;
  days: DayCell[];
  segments: Segment[];
  laneCount: number;
  hiddenByCol: number[];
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

// Max number of range bars drawn per day. Extra ranges fall into the "+N" counter.
const MAX_LANES = 2;
const LANE_HEIGHT = 20;
const LANE_GAP = 2;

function dateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

/**
 * Adjust this if your CalendarEvent names the end date differently
 * (e.g. `end_date`, `endsAt`). Returns "YYYY-MM-DD" or null.
 */
function getEndKey(event: CalendarEvent): string | null {
  const raw = (event as CalendarEvent & { endDate?: string | null }).endDate;

  return raw ? raw.slice(0, 10) : null;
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
  // Split events into multi-day ranges (drawn as bars) and single-day events.
  const { ranges, singleByDate } = useMemo(() => {
    const starts = new Map<string, string>();
    const byId = new Map<string, CalendarEvent>();

    eventsByDate.forEach((list, key) => {
      list.forEach((event) => {
        const id = String(event.id);
        const known = starts.get(id);

        if (!known || key < known) starts.set(id, key);
        byId.set(id, event);
      });
    });

    const rangeList: RangeEvent[] = [];
    const rangeIds = new Set<string>();

    byId.forEach((event, id) => {
      const start = starts.get(id)!;
      const end = getEndKey(event);

      if (end && end > start) {
        rangeList.push({ event, start, end });
        rangeIds.add(id);
      }
    });

    const singles = new Map<string, CalendarEvent[]>();

    eventsByDate.forEach((list, key) => {
      singles.set(
        key,
        list.filter((event) => !rangeIds.has(String(event.id))),
      );
    });

    return { ranges: rangeList, singleByDate: singles };
  }, [eventsByDate]);

  const weeks = useMemo(() => {
    const result: Week[] = [];

    for (let i = 0; i < calendarDays.length; i += 7) {
      const days: DayCell[] = calendarDays
        .slice(i, i + 7)
        .map((date) => ({ key: dateKey(date), date }));

      const first = days[0].key;
      const last = days[days.length - 1].key;

      const inWeek = ranges
        .filter((r) => r.start <= last && r.end >= first)
        .sort(
          (a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end),
        );

      const laneEnds: number[] = [];
      const segments: Segment[] = [];
      const hiddenByCol = Array<number>(days.length).fill(0);

      inWeek.forEach((r) => {
        const startCol = Math.max(
          days.findIndex((d) => d.key >= r.start),
          0,
        );
        const endCol = days.filter((d) => d.key <= r.end).length - 1;

        let lane = laneEnds.findIndex((end) => end < startCol);
        if (lane === -1) lane = laneEnds.length;

        if (lane >= MAX_LANES) {
          for (let c = startCol; c <= endCol; c++) hiddenByCol[c] += 1;

          return;
        }

        laneEnds[lane] = endCol;
        segments.push({
          event: r.event,
          startCol,
          endCol,
          lane,
          continuesBefore: r.start < first,
          continuesAfter: r.end > last,
        });
      });

      result.push({
        key: first,
        days,
        segments,
        laneCount: laneEnds.length,
        hiddenByCol,
      });
    }

    return result;
  }, [calendarDays, ranges]);

  const currentMonth = currentDate.getMonth();

  return (
    <div
      role="grid"
      aria-label="Calendário mensal"
      className="min-w-0 overflow-hidden rounded-2xl border border-black/[0.06] bg-white"
    >
      <div
        role="row"
        className="grid grid-cols-7 gap-px border-b border-black/[0.06] bg-black/[0.06]"
      >
        {WEEKDAYS.map((day, index) => (
          <div
            key={day.short}
            role="columnheader"
            aria-label={day.long}
            className={`bg-[#F7F7F5] px-1 py-2.5 text-center text-[11px] font-medium sm:py-3 sm:text-xs ${
              index >= 5 ? "text-black/35" : "text-black/55"
            }`}
          >
            <span className="md:hidden">{day.short}</span>
            <span className="hidden md:inline">{day.long}</span>
          </div>
        ))}
      </div>

      <div className="grid auto-rows-fr gap-px bg-black/[0.06]">
        {weeks.map((week) => (
          <div
            key={week.key}
            role="row"
            className="relative grid grid-cols-7 gap-px"
          >
            {week.days.map(({ key, date }, col) => {
              const inMonth = date.getMonth() === currentMonth;

              return (
                <div
                  key={key}
                  role="gridcell"
                  aria-selected={selectedDate === key}
                  className={`min-w-0 [&>*]:h-full [&>*]:w-full ${
                    inMonth ? "bg-white" : "bg-[#FBFBFA]"
                  }`}
                >
                  <CalendarDay
                    date={date}
                    currentDate={currentDate}
                    todayKey={todayKey}
                    selectedDate={selectedDate}
                    events={singleByDate.get(key) ?? EMPTY_EVENTS}
                    laneCount={week.laneCount}
                    extraCount={week.hiddenByCol[col]}
                    onSelectDate={onSelectDate}
                    onSelectEvent={onSelectEvent}
                  />
                </div>
              );
            })}

            {/* Range bars: one grid layer over the week, spanning columns. */}
            {week.segments.length > 0 && (
              <div
                className="pointer-events-none absolute inset-x-0 top-10 z-10 grid grid-cols-7 gap-x-px"
                style={{
                  gridAutoRows: LANE_HEIGHT,
                  rowGap: LANE_GAP,
                }}
              >
                {week.segments.map((seg) => {
                  const isCancelled = seg.event.status === "cancelled";

                  return (
                    <button
                      key={`${seg.event.id}-${week.key}`}
                      type="button"
                      onClick={() => {
                        onSelectDate(week.days[seg.startCol].key);
                        onSelectEvent?.(seg.event);
                      }}
                      title={seg.event.title}
                      aria-label={`Abrir evento: ${seg.event.title}`}
                      className={[
                        "pointer-events-auto flex min-w-0 items-center gap-1 overflow-hidden px-1.5 text-left text-[10px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] sm:text-[11px]",
                        getEventStyle(seg.event),
                        seg.continuesBefore ? "" : "rounded-l-md",
                        seg.continuesAfter ? "" : "rounded-r-md",
                        isCancelled ? "" : "hover:brightness-95",
                      ].join(" ")}
                      style={{
                        gridColumn: `${seg.startCol + 1} / ${seg.endCol + 2}`,
                        gridRow: seg.lane + 1,
                        marginLeft: seg.continuesBefore ? 0 : 4,
                        marginRight: seg.continuesAfter ? 0 : 4,
                        // The coloured accent only belongs on the real start of the range.
                        borderLeftWidth: seg.continuesBefore ? 0 : undefined,
                      }}
                    >
                      {seg.continuesBefore && (
                        <span aria-hidden className="shrink-0 opacity-60">
                          ‹
                        </span>
                      )}

                      <span
                        className={`min-w-0 flex-1 truncate ${
                          isCancelled ? "line-through decoration-neutral-400" : ""
                        }`}
                      >
                        {seg.event.title}
                      </span>

                      {seg.continuesAfter && (
                        <span aria-hidden className="shrink-0 opacity-60">
                          ›
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}