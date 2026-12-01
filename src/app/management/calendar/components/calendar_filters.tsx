
"use client";

import type { EventType } from "../types";

export type CalendarStatusFilter =
  | "all"
  | "scheduled"
  | "cancelled";

type Props = {
  activeFilter: EventType | "all";
  onChange: (filter: EventType | "all") => void;
  activeStatusFilter: CalendarStatusFilter;
  onStatusChange: (filter: CalendarStatusFilter) => void;
};

const EVENT_FILTERS: Array<{
  value: EventType | "all";
  label: string;
}> = [
  { value: "all", label: "Todos" },
  { value: "meeting", label: "Reuniões" },
  { value: "site_visit", label: "Visitas ao local" },
  { value: "task", label: "Tarefas" },
  { value: "deadline", label: "Prazos" },
  { value: "submission", label: "Submissões" },
  { value: "project", label: "Projectos" },
];

const STATUS_FILTERS: Array<{
  value: CalendarStatusFilter;
  label: string;
}> = [
  { value: "all", label: "Todos os estados" },
  { value: "scheduled", label: "Agendados" },
  { value: "cancelled", label: "Cancelados" },
];

export default function CalendarFilters({
  activeFilter,
  onChange,
  activeStatusFilter,
  onStatusChange,
}: Props) {
  return (
    <div className="space-y-3">
      {/* Event type filters */}
      <div
        role="group"
        aria-label="Filtrar por tipo de evento"
        className="-mx-1 flex min-w-0 items-center gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3"
      >
        {EVENT_FILTERS.map((filter) => {
          const active = activeFilter === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => onChange(filter.value)}
              aria-pressed={active}
              className={[
                "h-9 shrink-0 rounded-full border px-4 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] focus-visible:ring-offset-2 sm:h-10 sm:px-5 sm:text-sm",
                active
                  ? "border-[#002950] bg-[#002950] text-white"
                  : "border-black/[0.08] bg-white text-black/65 hover:bg-black/[0.025] hover:text-[#002950]",
              ].join(" ")}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Event status filters */}
      <div
        role="group"
        aria-label="Filtrar por estado"
        className="flex flex-wrap items-center gap-2"
      >
        {STATUS_FILTERS.map((filter) => {
          const active = activeStatusFilter === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => onStatusChange(filter.value)}
              aria-pressed={active}
              className={[
                "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] focus-visible:ring-offset-2",
                active
                  ? "border-black/20 bg-black/[0.06] text-[#002950]"
                  : "border-transparent bg-transparent text-black/50 hover:bg-black/[0.035] hover:text-[#002950]",
              ].join(" ")}
            >
              {filter.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
