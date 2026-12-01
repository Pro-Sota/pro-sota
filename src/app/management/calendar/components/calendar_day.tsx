"use client";

import type { CalendarEvent } from "../types";

type Props = {
  date: Date;
  currentDate: Date;
  todayKey: string;
  selectedDate: string | null;
  events: CalendarEvent[];
  /** Rows reserved at the top for multi-day range bars drawn by MonthView. */
  laneCount?: number;
  /** Range events that did not fit in the visible lanes, added to the "+N" counter. */
  extraCount?: number;
  onSelectDate: (date: string) => void;
  onSelectEvent?: (event: CalendarEvent) => void;
};

// Must match LANE_HEIGHT + LANE_GAP in month_view.tsx.
const LANE_SLOT = 22;
const MAX_VISIBLE = 3;

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getSource(event: CalendarEvent) {
  return event.source || event.type;
}

export function getEventStyle(event: CalendarEvent) {
  if (event.status === "cancelled") {
    return "border-l-2 border-neutral-400 bg-neutral-100 text-neutral-500";
  }

  switch (getSource(event)) {
    case "project":
      return "border-l-2 border-[#002950] bg-[#002950]/[0.07] text-[#002950]";

    case "task":
      return "border-l-2 border-[#BD9655] bg-[#BD9655]/[0.14] text-[#78551F]";

    case "submission":
      return "border-l-2 border-[#648A78] bg-[#648A78]/[0.12] text-[#426B58]";

    case "deadline":
      return "border-l-2 border-red-400 bg-red-50 text-red-800";

    case "meeting":
      return "border-l-2 border-blue-500 bg-blue-50 text-blue-800";

    case "site_visit":
      return "border-l-2 border-violet-500 bg-violet-50 text-violet-800";

    default:
      return "border-l-2 border-[#002950]/30 bg-[#002950]/[0.04] text-[#002950]";
  }
}

export default function CalendarDay({
  date,
  currentDate,
  todayKey,
  selectedDate,
  events,
  laneCount = 0,
  extraCount = 0,
  onSelectDate,
  onSelectEvent,
}: Props) {
  const dateKey = getDateKey(date);

  const isCurrentMonth =
    date.getMonth() === currentDate.getMonth() &&
    date.getFullYear() === currentDate.getFullYear();

  const isToday = dateKey === todayKey;
  const isSelected = dateKey === selectedDate;

  // Range bars take up room, so show fewer single-day events beneath them.
  const maxVisible = Math.max(MAX_VISIBLE - laneCount, 1);

  const visibleEvents = events.slice(0, maxVisible);
  const remainingCount = Math.max(events.length - maxVisible, 0) + extraCount;

  return (
    <div
      className={[
        "min-h-[96px] min-w-0 p-2 transition-colors sm:min-h-[115px]",
        isSelected
          ? "bg-[#002950]/[0.025]"
          : !isCurrentMonth
            ? "bg-black/[0.015]"
            : "bg-white",
      ].join(" ")}
    >
      <button
        type="button"
        onClick={() => onSelectDate(dateKey)}
        className="mb-1 flex w-full items-center rounded-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655]"
        aria-label={`Selecionar ${date.toLocaleDateString("pt-PT", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`}
        aria-pressed={isSelected}
      >
        <span
          className={[
            "flex size-7 items-center justify-center rounded-full text-xs font-medium",
            isToday
              ? "bg-[#002950] text-white"
              : isSelected
                ? "bg-[#BD9655]/15 text-[#002950]"
                : isCurrentMonth
                  ? "text-black/70"
                  : "text-black/25",
          ].join(" ")}
        >
          {date.getDate()}
        </span>
      </button>

      {/* Space where MonthView draws the range bars. */}
      {laneCount > 0 && (
        <div aria-hidden style={{ height: laneCount * LANE_SLOT }} />
      )}

      <div className="space-y-1">
        {visibleEvents.map((event) => {
          const isCancelled = event.status === "cancelled";

          return (
            <button
              key={event.id}
              type="button"
              onClick={() => {
                onSelectDate(dateKey);
                onSelectEvent?.(event);
              }}
              className={[
                "flex w-full min-w-0 items-center gap-1 overflow-hidden rounded-r-md px-1.5 py-1 text-left text-[10px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] sm:text-[11px]",
                getEventStyle(event),
                !isCurrentMonth
                  ? "opacity-40"
                  : isCancelled
                    ? ""
                    : "hover:brightness-95",
              ].join(" ")}
              title={
                isCancelled
                  ? `${event.title} — Cancelada`
                  : event.title
              }
              aria-label={
                isCancelled
                  ? `Abrir evento cancelado: ${event.title}`
                  : `Abrir evento: ${event.title}`
              }
            >
              {event.time && (
                <span className="shrink-0 font-semibold">
                  {event.time}
                </span>
              )}

              <span
                className={[
                  "min-w-0 flex-1 truncate",
                  isCancelled
                    ? "line-through decoration-neutral-400"
                    : "",
                ].join(" ")}
              >
                {event.title}
              </span>

              {isCancelled && (
                <span className="shrink-0 text-[8px] font-bold uppercase tracking-wide text-neutral-500">
                  Cancelada
                </span>
              )}
            </button>
          );
        })}

        {remainingCount > 0 && (
          <button
            type="button"
            onClick={() => onSelectDate(dateKey)}
            className="rounded-sm px-1.5 py-0.5 text-[10px] font-semibold text-[#002950]/70 hover:text-[#002950] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] sm:text-[11px]"
            aria-label={`Ver mais ${remainingCount} eventos de ${date.toLocaleDateString("pt-PT")}`}
          >
            + {remainingCount}
          </button>
        )}
      </div>
    </div>
  );
}