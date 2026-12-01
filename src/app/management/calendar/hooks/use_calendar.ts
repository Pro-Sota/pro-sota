
"use client";

import { useEffect, useMemo, useState } from "react";

import type {
  CalendarEvent,
  EventType,
} from "../types";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type CalendarView = "month" | "week" | "day";

type UseCalendarProps = {
  events: CalendarEvent[];
  rangeEvents?: CalendarEvent[];
};

/* -------------------------------------------------------------------------- */
/* Date helpers                                                               */
/* -------------------------------------------------------------------------- */

function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDateKey(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(0, 0, 0, 0);

  return date;
}

function normalizeDate(value?: string | null): string {
  if (!value) return "";

  const normalized = value.slice(0, 10);

  return parseDateKey(normalized) ? normalized : "";
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);

  return result;
}

function addMonths(date: Date, amount: number): Date {
  const year = date.getFullYear();
  const month = date.getMonth() + amount;
  const day = date.getDate();

  // Prevent overflow when moving from dates such as 31 January.
  const firstDayOfTargetMonth = new Date(year, month, 1);
  const lastDayOfTargetMonth = new Date(
    firstDayOfTargetMonth.getFullYear(),
    firstDayOfTargetMonth.getMonth() + 1,
    0,
  ).getDate();

  return new Date(
    firstDayOfTargetMonth.getFullYear(),
    firstDayOfTargetMonth.getMonth(),
    Math.min(day, lastDayOfTargetMonth),
  );
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;

  result.setDate(result.getDate() + mondayOffset);
  result.setHours(0, 0, 0, 0);

  return result;
}

function endOfWeek(date: Date): Date {
  const result = startOfWeek(date);

  result.setDate(result.getDate() + 6);
  result.setHours(0, 0, 0, 0);

  return result;
}

function getDatesBetween(
  startDate: string,
  endDate: string,
): string[] {
  const dates: string[] = [];

  const current = parseDateKey(startDate);
  const end = parseDateKey(endDate);

  if (!current || !end || startDate > endDate) {
    return dates;
  }

  while (current <= end) {
    dates.push(getDateKey(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

function getDateRange(start: Date, amount: number): Date[] {
  return Array.from({ length: amount }, (_, index) =>
    addDays(start, index),
  );
}

/* -------------------------------------------------------------------------- */
/* Event helpers                                                              */
/* -------------------------------------------------------------------------- */

function getEventStartDate(event: CalendarEvent): string {
  return normalizeDate(
    event.startDate ||
      event.start_at ||
      event.date,
  );
}

function getEventEndDate(event: CalendarEvent): string {
  return normalizeDate(
    event.endDate ||
      event.end_at ||
      event.startDate ||
      event.start_at ||
      event.date,
  );
}

function getEventTime(event: CalendarEvent): string {
  if (event.time) return event.time;

  if (event.start_at) {
    const time = event.start_at.slice(11, 16);

    if (/^\d{2}:\d{2}$/.test(time)) {
      return time;
    }
  }

  return "";
}

function isEventOnDate(
  event: CalendarEvent,
  dateKey: string,
): boolean {
  const start = getEventStartDate(event);
  const end = getEventEndDate(event);

  return Boolean(
    start &&
      end &&
      start <= dateKey &&
      end >= dateKey,
  );
}

function getSource(event: CalendarEvent): string {
  return event.source || event.type;
}

function getEventIdentity(event: CalendarEvent): string {
  return `${getSource(event)}:${event.id}`;
}

function compareEvents(
  first: CalendarEvent,
  second: CalendarEvent,
): number {
  const firstDate = getEventStartDate(first);
  const secondDate = getEventStartDate(second);

  const dateComparison = firstDate.localeCompare(secondDate);

  if (dateComparison !== 0) return dateComparison;

  return getEventTime(first).localeCompare(getEventTime(second));
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function matchesFilter(
  event: CalendarEvent,
  filter: EventType | "all",
): boolean {
  if (filter === "all") return true;

  return getSource(event) === filter;
}

function matchesSearch(
  event: CalendarEvent,
  search: string,
): boolean {
  const value = search.trim().toLowerCase();

  if (!value) return true;

  const searchable = [
    event.title,
    event.description,
    event.project,
    event.location,
    event.type,
    event.source,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return searchable.includes(value);
}

/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export function useCalendar({
  events,
  rangeEvents = [],
}: UseCalendarProps) {
  /* ---------------------------------------------------------------------- */
  /* State                                                                  */
  /* ---------------------------------------------------------------------- */

  const [currentDate, setCurrentDate] = useState(
    () => new Date(),
  );

  const [selectedDate, setSelectedDateState] = useState<
    string | null
  >(() => getDateKey(new Date()));

  const [view, setView] = useState<CalendarView>("month");

  const [activeFilter, setActiveFilter] =
    useState<EventType | "all">("all");

  const [search, setSearch] = useState("");

  /* ---------------------------------------------------------------------- */
  /* Current date                                                           */
  /* ---------------------------------------------------------------------- */

  const [today, setToday] = useState(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);

    return date;
  });

  useEffect(() => {
    const updateToday = () => {
      const next = new Date();
      next.setHours(0, 0, 0, 0);

      setToday((current) =>
        getDateKey(current) === getDateKey(next)
          ? current
          : next,
      );
    };

    const interval = window.setInterval(
      updateToday,
      60_000,
    );

    return () => window.clearInterval(interval);
  }, []);

  const todayKey = useMemo(
    () => getDateKey(today),
    [today],
  );

  /* ---------------------------------------------------------------------- */
  /* Selected date                                                           */
  /* ---------------------------------------------------------------------- */

  function setSelectedDate(date: string | null) {
    setSelectedDateState(date);

    if (!date) return;

    const parsed = parseDateKey(date);

    if (parsed) {
      setCurrentDate(parsed);
    }
  }

  const anchorDate = useMemo(() => {
    if (selectedDate) {
      const parsed = parseDateKey(selectedDate);

      if (parsed) return parsed;
    }

    return currentDate;
  }, [selectedDate, currentDate]);

  /* ---------------------------------------------------------------------- */
  /* Month grid                                                              */
  /* ---------------------------------------------------------------------- */

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const weekday = firstDay.getDay();
    const mondayOffset = weekday === 0 ? 6 : weekday - 1;

    const startDate = new Date(
      year,
      month,
      1 - mondayOffset,
    );

    return getDateRange(startDate, 42).map((date) => {
      date.setHours(0, 0, 0, 0);
      return date;
    });
  }, [currentDate]);

  /* ---------------------------------------------------------------------- */
  /* Visible dates                                                           */
  /* ---------------------------------------------------------------------- */

  const visibleDates = useMemo(() => {
    switch (view) {
      case "week":
        return getDateRange(
          startOfWeek(anchorDate),
          7,
        );

      case "day":
        return [new Date(anchorDate)];

      case "month":
      default:
        return calendarDays;
    }
  }, [view, anchorDate, calendarDays]);

  /* ---------------------------------------------------------------------- */
  /* Unified events                                                          */
  /* ---------------------------------------------------------------------- */

  const allEvents = useMemo(() => {
    const unique = new Map<string, CalendarEvent>();

    for (const event of events) {
      unique.set(getEventIdentity(event), event);
    }

    // Range records take precedence when the same source record exists.
    for (const event of rangeEvents) {
      unique.set(getEventIdentity(event), event);
    }

    return [...unique.values()];
  }, [events, rangeEvents]);

  /* ---------------------------------------------------------------------- */
  /* Filtering                                                               */
  /* ---------------------------------------------------------------------- */

  const filteredEvents = useMemo(() => {
    return allEvents
      .filter((event) =>
        matchesFilter(event, activeFilter),
      )
      .filter((event) =>
        matchesSearch(event, search),
      )
      .sort(compareEvents);
  }, [allEvents, activeFilter, search]);

  /* ---------------------------------------------------------------------- */
  /* Events grouped by date                                                  */
  /* ---------------------------------------------------------------------- */

  const eventsByDate = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();

    for (const event of filteredEvents) {
      const startDate = getEventStartDate(event);
      const endDate = getEventEndDate(event);

      if (!startDate || !endDate) continue;

      const dates = getDatesBetween(
        startDate,
        endDate,
      );

      for (const key of dates) {
        const existing = result.get(key) ?? [];

        existing.push(event);
        result.set(key, existing);
      }
    }

    return result;
  }, [filteredEvents]);

  /* ---------------------------------------------------------------------- */
  /* Selected events                                                         */
  /* ---------------------------------------------------------------------- */

  const selectedEvents = useMemo(() => {
    if (!selectedDate) return [];

    return eventsByDate.get(selectedDate) ?? [];
  }, [eventsByDate, selectedDate]);

  /* ---------------------------------------------------------------------- */
  /* Monthly events                                                          */
  /* ---------------------------------------------------------------------- */

  const monthEvents = useMemo(() => {
    const monthStart = getDateKey(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1,
      ),
    );

    const monthEnd = getDateKey(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        0,
      ),
    );

    return filteredEvents.filter((event) => {
      const start = getEventStartDate(event);
      const end = getEventEndDate(event);

      return Boolean(
        start &&
          end &&
          start <= monthEnd &&
          end >= monthStart,
      );
    });
  }, [currentDate, filteredEvents]);

  /* ---------------------------------------------------------------------- */
  /* Today's events                                                          */
  /* ---------------------------------------------------------------------- */

const todayEvents = useMemo(
  () =>
    filteredEvents.filter(
      (event) =>
        event.status !== "cancelled" &&
        isEventOnDate(event, todayKey),
    ),
  [filteredEvents, todayKey],
);

  /* ---------------------------------------------------------------------- */
  /* Next seven days                                                         */
  /* ---------------------------------------------------------------------- */

  const nextSevenDaysKey = useMemo(
    () => getDateKey(addDays(today, 6)),
    [today],
  );

  const nextSevenDaysEvents = useMemo(
    () =>
      filteredEvents.filter((event) => {
        const start = getEventStartDate(event);
        const end = getEventEndDate(event);

        return Boolean(
          start &&
            end &&
            start <= nextSevenDaysKey &&
            end >= todayKey,
        );
      }),
    [filteredEvents, todayKey, nextSevenDaysKey],
  );

  /* ---------------------------------------------------------------------- */
  /* Upcoming deadlines                                                      */
  /* ---------------------------------------------------------------------- */

  const upcomingDeadlines = useMemo(
    () =>
      filteredEvents.filter((event) => {
        if (getSource(event) !== "deadline") {
          return false;
        }

        const start = getEventStartDate(event);
        const end = getEventEndDate(event);

        return Boolean(
          start &&
            end &&
            start <= nextSevenDaysKey &&
            end >= todayKey,
        );
      }),
    [filteredEvents, todayKey, nextSevenDaysKey],
  );

  /* ---------------------------------------------------------------------- */
  /* Upcoming events                                                         */
  /* ---------------------------------------------------------------------- */

  const upcomingEvents = useMemo(
    () =>
      filteredEvents
        .filter((event) => {
          const end = getEventEndDate(event);

          return Boolean(end && end >= todayKey);
        })
        .sort(compareEvents)
        .slice(0, 5),
    [filteredEvents, todayKey],
  );

  /* ---------------------------------------------------------------------- */
  /* Current week summary                                                    */
  /* ---------------------------------------------------------------------- */

  const weekStart = useMemo(
    () => startOfWeek(today),
    [today],
  );

  const weekEnd = useMemo(
    () => endOfWeek(today),
    [today],
  );

  const weekStartKey = useMemo(
    () => getDateKey(weekStart),
    [weekStart],
  );

  const weekEndKey = useMemo(
    () => getDateKey(weekEnd),
    [weekEnd],
  );

  const thisWeekEvents = useMemo(
    () =>
      filteredEvents.filter((event) => {
        const start = getEventStartDate(event);
        const end = getEventEndDate(event);

        return Boolean(
          start &&
            end &&
            start <= weekEndKey &&
            end >= weekStartKey,
        );
      }),
    [filteredEvents, weekStartKey, weekEndKey],
  );

  const weekProjectCount = useMemo(
    () =>
      new Set(
        thisWeekEvents
          .filter(
            (event) => getSource(event) === "project",
          )
          .map(
            (event) =>
              event.projectId ??
              event.sourceId ??
              event.id,
          ),
      ).size,
    [thisWeekEvents],
  );

  /* ---------------------------------------------------------------------- */
  /* Labels                                                                  */
  /* ---------------------------------------------------------------------- */

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("pt-PT", {
        month: "long",
        year: "numeric",
      }).format(currentDate),
    [currentDate],
  );

  const weekLabel = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(
      "pt-PT",
      {
        day: "numeric",
        month: "short",
      },
    );

    return `${formatter.format(weekStart)} — ${formatter.format(weekEnd)}`;
  }, [weekStart, weekEnd]);

  const periodLabel = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(
      "pt-PT",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      },
    );

    switch (view) {
      case "week": {
        const start = startOfWeek(anchorDate);
        const end = endOfWeek(anchorDate);

        const sameMonth =
          start.getMonth() === end.getMonth() &&
          start.getFullYear() === end.getFullYear();

        if (sameMonth) {
          const monthFormatter =
            new Intl.DateTimeFormat("pt-PT", {
              month: "long",
              year: "numeric",
            });

          return `${start.getDate()}–${end.getDate()} de ${monthFormatter.format(start)}`;
        }

        return `${formatter.format(start)} — ${formatter.format(end)}`;
      }

      case "day":
        return formatter.format(anchorDate);

      case "month":
      default:
        return monthLabel;
    }
  }, [view, anchorDate, monthLabel]);

  /* ---------------------------------------------------------------------- */
  /* Navigation                                                              */
  /* ---------------------------------------------------------------------- */

  function changePeriod(amount: number) {
    const nextDate = (() => {
      switch (view) {
        case "week":
          return addDays(anchorDate, amount * 7);

        case "day":
          return addDays(anchorDate, amount);

        case "month":
        default:
          return addMonths(anchorDate, amount);
      }
    })();

    nextDate.setHours(0, 0, 0, 0);

    setCurrentDate(nextDate);
    setSelectedDateState(getDateKey(nextDate));
  }

  function previousPeriod() {
    changePeriod(-1);
  }

  function nextPeriod() {
    changePeriod(1);
  }

  // Kept for compatibility with the existing month toolbar.
  function changeMonth(amount: number) {
    const nextDate = addMonths(currentDate, amount);

    nextDate.setHours(0, 0, 0, 0);

    setCurrentDate(nextDate);
    setSelectedDateState(getDateKey(nextDate));
  }

  function goToday() {
    const next = new Date();
    next.setHours(0, 0, 0, 0);

    setToday(next);
    setCurrentDate(next);
    setSelectedDateState(getDateKey(next));
  }

  /* ---------------------------------------------------------------------- */
  /* Return                                                                  */
  /* ---------------------------------------------------------------------- */

  return {
    // View state
    view,
    setView,

    // Date state
    today,
    todayKey,
    currentDate,
    selectedDate,
    anchorDate,

    // Filters
    activeFilter,
    search,

    // Setters
    setCurrentDate,
    setSelectedDate,
    setActiveFilter,
    setSearch,

    // Calendar dates
    calendarDays,
    visibleDates,

    // Events
    allEvents,
    filteredEvents,
    eventsByDate,
    selectedEvents,

    // Statistics
    monthEvents,
    todayEvents,
    nextSevenDaysEvents,
    upcomingDeadlines,
    upcomingEvents,

    // Weekly summary
    weekStart,
    weekEnd,
    thisWeekEvents,
    weekProjectCount,

    // Labels
    monthLabel,
    weekLabel,
    periodLabel,

    // Navigation
    changeMonth,
    changePeriod,
    previousPeriod,
    nextPeriod,
    goToday,
  };
}
