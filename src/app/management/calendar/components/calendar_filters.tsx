
"use client";

import type { EventType } from "../types";

type Props = {
  activeFilter: EventType | "all";
  onChange: (filter: EventType | "all") => void;
};

const FILTERS: Array<{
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

export default function CalendarFilters({
  activeFilter,
  onChange,
}: Props) {
  return (
    <div
      role="group"
      aria-label="Filtrar eventos"
      className="-mx-1 flex min-w-0 items-center gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3"
    >
      {FILTERS.map((filter) => {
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
  );
}
