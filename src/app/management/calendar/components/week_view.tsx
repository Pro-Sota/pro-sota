
"use client";

import { useMemo } from "react";
import type { CalendarEvent } from "../types";

type Props = {
  dates: Date[];
  eventsByDate: Map<string, CalendarEvent[]>;
  selectedDate?: string | null;
  onSelectDate: (date: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
};

type PositionedEvent = {
  event: CalendarEvent;
  start: number;
  end: number;
  column: number;
  columns: number;
};

const START_HOUR = 8;
const END_HOUR = 17;
const HOUR_HEIGHT = 80;
const TIME_ZONE = "Africa/Luanda";

const hourLabels = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, index) => START_HOUR + index,
);

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/* -------------------------------------------------------------------------- */
/* Date helpers                                                               */
/* -------------------------------------------------------------------------- */

function getDateKey(date: Date): string {
  const parts = dateKeyFormatter.formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function getEventDate(value?: string | null): string {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return getDateKey(parsed);
}

function getTimeInLuanda(value?: string | null): number | null {
  if (!value) return null;

  const match = value.match(/^(\d{1,2}):(\d{2})/);

  if (match) {
    const hour = Number(match[1]);
    const minute = Number(match[2]);

    if (
      hour >= 0 &&
      hour <= 23 &&
      minute >= 0 &&
      minute <= 59
    ) {
      return hour * 60 + minute;
    }

    return null;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const parts = timeFormatter.formatToParts(parsed);

  const hour = Number(
    parts.find((part) => part.type === "hour")?.value,
  );

  const minute = Number(
    parts.find((part) => part.type === "minute")?.value,
  );

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return null;
  }

  return hour * 60 + minute;
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("pt-PT", {
    weekday: "short",
    timeZone: TIME_ZONE,
  })
    .format(date)
    .replace(".", "");
}

function formatDayNumber(date: Date): string {
  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    timeZone: TIME_ZONE,
  }).format(date);
}

function isToday(date: Date): boolean {
  return getDateKey(date) === getDateKey(new Date());
}

/* -------------------------------------------------------------------------- */
/* Event helpers                                                              */
/* -------------------------------------------------------------------------- */

function getSource(event: CalendarEvent): string {
  return String(event.source || event.type || "").toLowerCase();
}

function getEventIdentity(event: CalendarEvent): string {
  return `${getSource(event)}:${event.id}`;
}

function isAllDayEvent(event: CalendarEvent): boolean {
  return Boolean(
    event.all_day ||
      (!event.time && !event.start_at),
  );
}

function getEventStartDate(event: CalendarEvent): string {
  return getEventDate(
    event.startDate ||
      event.start_at ||
      event.date,
  );
}

function getEventEndDate(event: CalendarEvent): string {
  return getEventDate(
    event.endDate ||
      event.end_at ||
      event.startDate ||
      event.start_at ||
      event.date,
  );
}

function getEventStartMinute(event: CalendarEvent): number | null {
  return (
    getTimeInLuanda(event.time) ??
    getTimeInLuanda(event.start_at)
  );
}

function getEventEndMinute(event: CalendarEvent): number | null {
  return getTimeInLuanda(event.end_at);
}

function getEventLabel(event: CalendarEvent): string {
  return event.title || "Evento";
}

function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(
    remainingMinutes,
  ).padStart(2, "0")}`;
}

/* -------------------------------------------------------------------------- */
/* Event positioning                                                          */
/* -------------------------------------------------------------------------- */

function getPositionedEvents(
  events: CalendarEvent[],
  dateKey: string,
): PositionedEvent[] {
  const dayStart = START_HOUR * 60;
  const dayEnd = END_HOUR * 60;

  const timedEvents = events
    .filter((event) => !isAllDayEvent(event))
    .map((event) => {
      const eventStartDate = getEventStartDate(event);
      const eventEndDate = getEventEndDate(event);

      if (
        !eventStartDate ||
        !eventEndDate ||
        eventStartDate > dateKey ||
        eventEndDate < dateKey
      ) {
        return null;
      }

      const isFirstDay = eventStartDate === dateKey;
      const isLastDay = eventEndDate === dateKey;

      let start = isFirstDay
        ? getEventStartMinute(event)
        : dayStart;

      let end = isLastDay
        ? getEventEndMinute(event)
        : dayEnd;

      if (start === null) return null;

      if (end === null) {
        end = start + 60;
      }

      start = Math.max(start, dayStart);
      end = Math.min(end, dayEnd);

      if (end <= start || start >= dayEnd || end <= dayStart) {
        return null;
      }

      return {
        event,
        start,
        end,
        column: 0,
        columns: 1,
      };
    })
    .filter(
      (event): event is PositionedEvent =>
        event !== null,
    )
    .sort(
      (a, b) =>
        a.start - b.start || b.end - a.end,
    );

  const groups: PositionedEvent[][] = [];

  let currentGroup: PositionedEvent[] = [];
  let groupEnd = -1;

  for (const event of timedEvents) {
    if (
      currentGroup.length === 0 ||
      event.start < groupEnd
    ) {
      currentGroup.push(event);
      groupEnd = Math.max(groupEnd, event.end);
    } else {
      groups.push(currentGroup);
      currentGroup = [event];
      groupEnd = event.end;
    }
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  for (const group of groups) {
    const columnEnds: number[] = [];

    for (const event of group) {
      let column = columnEnds.findIndex(
        (end) => end <= event.start,
      );

      if (column === -1) {
        column = columnEnds.length;
        columnEnds.push(event.end);
      } else {
        columnEnds[column] = event.end;
      }

      event.column = column;
    }

    const totalColumns = columnEnds.length;

    for (const event of group) {
      event.columns = totalColumns;
    }
  }

  return timedEvents;
}

/* -------------------------------------------------------------------------- */
/* Event styles                                                               */
/* -------------------------------------------------------------------------- */

function getEventStyle(event: CalendarEvent) {
  if (event.status === "cancelled") {
    return "border-l-neutral-400 bg-neutral-100 text-neutral-500";
  }

  const source = getSource(event);

  switch (source) {
    case "project":
      return "border-l-[#002950] bg-[#002950]/[0.09] text-[#002950]";

    case "task":
      return "border-l-[#BD9655] bg-[#BD9655]/[0.14] text-[#72501F]";

    case "meeting":
      return "border-l-[#8064A2] bg-[#8064A2]/[0.12] text-[#60447F]";

    case "site_visit":
      return "border-l-[#43836C] bg-[#43836C]/[0.12] text-[#28644D]";

    case "deadline":
      return "border-l-[#C65B55] bg-[#C65B55]/[0.12] text-[#A33E38]";

    case "submission":
      return "border-l-[#477FA9] bg-[#477FA9]/[0.12] text-[#32658B]";

    default:
      return "border-l-neutral-400 bg-neutral-100 text-neutral-700";
  }
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function CalendarWeekView({
  dates,
  eventsByDate,
  selectedDate,
  onSelectDate,
  onSelectEvent,
}: Props) {
  const dayData = useMemo(
    () =>
      dates.map((date) => {
        const dateKey = getDateKey(date);

        const uniqueEvents = new Map(
          (eventsByDate.get(dateKey) ?? []).map((event) => [
            getEventIdentity(event),
            event,
          ]),
        );

        const events = Array.from(uniqueEvents.values());

        return {
          date,
          dateKey,
          allDayEvents: events.filter(isAllDayEvent),
          positionedEvents: getPositionedEvents(events, dateKey),
          today: isToday(date),
          selected: selectedDate === dateKey,
        };
      }),
    [dates, eventsByDate, selectedDate],
  );

  const allDayRowHeight = useMemo(() => {
    const maximum = Math.max(
      1,
      ...dayData.map((day) =>
        Math.min(day.allDayEvents.length, 4),
      ),
    );

    return maximum * 30 + 16;
  }, [dayData]);

  const totalHeight =
    (END_HOUR - START_HOUR) * HOUR_HEIGHT;

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          {/* Day headers */}
          <div className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))] border-b border-neutral-200 bg-white">
            <div className="border-r border-neutral-100" />

            {dayData.map((day) => (
              <div
                key={day.dateKey}
                className={`flex min-h-[76px] items-center justify-center border-r border-neutral-100 px-1 py-2 last:border-r-0 ${
                  day.today ? "bg-[#002950]/[0.035]" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDate(day.dateKey)}
                  aria-label={`Ver ${formatDay(day.date)} ${formatDayNumber(day.date)}`}
                  aria-pressed={day.selected}
                  className={`group flex min-w-0 flex-col items-center gap-1 rounded-lg px-3 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] ${
                    day.selected
                      ? "bg-[#002950]/[0.08]"
                      : "hover:bg-neutral-100"
                  }`}
                >
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${
                      day.today
                        ? "text-[#BD9655]"
                        : "text-neutral-600"
                    }`}
                  >
                    {formatDay(day.date)}
                  </span>

                  <span
                    className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      day.selected
                        ? "bg-[#002950] text-white"
                        : day.today
                          ? "border border-[#002950] text-[#002950]"
                          : "text-neutral-800 group-hover:bg-neutral-200"
                    }`}
                  >
                    {formatDayNumber(day.date)}
                  </span>
                </button>
              </div>
            ))}
          </div>

          {/* All-day events */}
          <div
            className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))] border-b border-neutral-200"
            style={{ minHeight: allDayRowHeight }}
          >
            <div className="flex items-start justify-center border-r border-neutral-100 px-1 py-3">
              <span className="text-center text-[10px] font-semibold leading-4 text-neutral-500">
                Dia todo
              </span>
            </div>

            {dayData.map((day) => (
              <div
                key={day.dateKey}
                className={`flex flex-col gap-1 border-r border-neutral-100 p-1.5 last:border-r-0 ${
                  day.selected ? "bg-[#002950]/[0.025]" : ""
                }`}
              >
                {day.allDayEvents
                  .slice(0, 4)
                  .map((event) => {
                    const isCancelled = event.status === "cancelled";

                    return (
                      <button
                        key={getEventIdentity(event)}
                        type="button"
                        onClick={() => onSelectEvent(event)}
                        title={
                          isCancelled
                            ? `${getEventLabel(event)} — Cancelada`
                            : getEventLabel(event)
                        }
                        aria-label={
                          isCancelled
                            ? `${getEventLabel(event)}, cancelada`
                            : getEventLabel(event)
                        }
                        className={`flex w-full min-w-0 items-center gap-1 truncate rounded-md border-l-[3px] px-1.5 py-1 text-left text-[10px] font-semibold leading-4 transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] ${getEventStyle(event)}`}
                      >
                        <span
                          className={`min-w-0 flex-1 truncate ${
                            isCancelled
                              ? "line-through decoration-neutral-400"
                              : ""
                          }`}
                        >
                          {getEventLabel(event)}
                        </span>

                        {isCancelled && (
                          <span className="shrink-0 text-[8px] font-bold uppercase tracking-wide text-neutral-500">
                            Cancelada
                          </span>
                        )}
                      </button>
                    );
                  })}

                {day.allDayEvents.length > 4 && (
                  <span className="px-1 text-[10px] font-medium text-neutral-600">
                    +{day.allDayEvents.length - 4} eventos
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Hourly schedule */}
          <div className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))]">
            {/* Time labels */}
            <div
              className="relative border-r border-neutral-200 bg-neutral-50/60"
              style={{ height: totalHeight }}
            >
              {hourLabels.map((hour) => {
                const isFirstHour = hour === START_HOUR;
                const isLastHour = hour === END_HOUR;

                return (
                  <span
                    key={hour}
                    className={`absolute right-2 z-10 whitespace-nowrap tabular-nums ${
                      isFirstHour || isLastHour
                        ? "text-[11px] font-bold text-[#002950]"
                        : "text-[11px] font-semibold text-neutral-600"
                    }`}
                    style={{
                      top: (hour - START_HOUR) * HOUR_HEIGHT,
                      transform: isFirstHour
                        ? "translateY(3px)"
                        : isLastHour
                          ? "translateY(-100%) translateY(-3px)"
                          : "translateY(-50%)",
                    }}
                  >
                    {formatHour(hour)}
                  </span>
                );
              })}
            </div>

            {/* Day columns */}
            {dayData.map((day) => (
              <div
                key={day.dateKey}
                className={`relative border-r border-neutral-100 last:border-r-0 ${
                  day.selected
                    ? "bg-[#002950]/[0.025]"
                    : day.today
                      ? "bg-[#002950]/[0.015]"
                      : ""
                }`}
                style={{ height: totalHeight }}
              >
                {hourLabels.map((hour) => {
                  const isBoundary =
                    hour === START_HOUR || hour === END_HOUR;

                  return (
                    <div
                      key={hour}
                      className={`absolute left-0 right-0 border-t ${
                        isBoundary
                          ? "border-[#002950]/25 border-t-2"
                          : "border-neutral-200"
                      }`}
                      style={{
                        top: (hour - START_HOUR) * HOUR_HEIGHT,
                      }}
                    />
                  );
                })}

                {hourLabels.slice(0, -1).map((hour) => (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 border-t border-dashed border-neutral-100"
                    style={{
                      top:
                        (hour - START_HOUR) * HOUR_HEIGHT +
                        HOUR_HEIGHT / 2,
                    }}
                  />
                ))}

                {/* Timed events */}
                {day.positionedEvents.map((item) => {
                  const top =
                    ((item.start - START_HOUR * 60) / 60) *
                    HOUR_HEIGHT;

                  const calculatedHeight =
                    ((item.end - item.start) / 60) *
                    HOUR_HEIGHT;

                  const height = Math.min(
                    Math.max(calculatedHeight, 18),
                    totalHeight - top,
                  );

                  const width = 100 / item.columns;
                  const left = width * item.column;

                  const timeLabel = `${formatTime(item.start)} – ${formatTime(item.end)}`;
                  const isCancelled = item.event.status === "cancelled";

                  return (
                    <button
                      key={getEventIdentity(item.event)}
                      type="button"
                      onClick={() => onSelectEvent(item.event)}
                      title={
                        isCancelled
                          ? `${getEventLabel(item.event)} — ${timeLabel} — Cancelada`
                          : `${getEventLabel(item.event)} · ${timeLabel}`
                      }
                      aria-label={
                        isCancelled
                          ? `${getEventLabel(item.event)}, ${timeLabel}, cancelada`
                          : `${getEventLabel(item.event)}, ${timeLabel}`
                      }
                      className={`absolute z-10 overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[10px] leading-tight transition-opacity hover:opacity-80 focus:outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#BD9655] ${getEventStyle(item.event)}`}
                      style={{
                        top,
                        height,
                        left: `calc(${left}% + 2px)`,
                        width: `calc(${width}% - 4px)`,
                      }}
                    >
                      <span
                        className={`block truncate font-semibold ${
                          isCancelled
                            ? "line-through decoration-neutral-400"
                            : ""
                        }`}
                      >
                        {getEventLabel(item.event)}
                      </span>

                      {height >= 38 && (
                        <span className="mt-1 block truncate text-[9px] font-medium opacity-80">
                          {timeLabel}
                        </span>
                      )}

                      {isCancelled && height >= 38 && (
                        <span className="mt-1 block truncate text-[9px] font-bold uppercase tracking-wide text-neutral-500">
                          Cancelada
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-neutral-100 px-3 py-2.5">
        <span className="text-[11px] font-medium text-neutral-600">
          Horário de Angola (WAT · UTC+1)
        </span>

        <span className="text-[11px] font-semibold tabular-nums text-[#002950]">
          {formatHour(START_HOUR)} – {formatHour(END_HOUR)}
        </span>
      </div>
    </div>
  );
}
