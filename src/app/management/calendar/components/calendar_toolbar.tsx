
"use client";

import {
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";

import type { CalendarView } from "../hooks/use_calendar";

type Props = {
  periodLabel: string;
  view: CalendarView;
  search: string;
  onSearchChange: (value: string) => void;
  onViewChange: (view: CalendarView) => void;
  onPreviousPeriod: () => void;
  onNextPeriod: () => void;
  onToday: () => void;
};

const viewOptions: {
  value: CalendarView;
  label: string;
}[] = [
  { value: "month", label: "Mês" },
  { value: "week", label: "Semana" },
  { value: "day", label: "Dia" },
];

const navigationLabels: Record<
  CalendarView,
  { previous: string; next: string }
> = {
  month: {
    previous: "Mês anterior",
    next: "Próximo mês",
  },
  week: {
    previous: "Semana anterior",
    next: "Próxima semana",
  },
  day: {
    previous: "Dia anterior",
    next: "Próximo dia",
  },
};

export default function CalendarToolbar({
  periodLabel,
  view,
  search,
  onSearchChange,
  onViewChange,
  onPreviousPeriod,
  onNextPeriod,
  onToday,
}: Props) {
  const labels = navigationLabels[view];

  return (
    <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
      {/* Navigation and view selector */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToday}
            className="h-10 shrink-0 rounded-xl border border-black/[0.08] bg-white px-4 text-sm font-medium text-[#002950] transition-colors hover:bg-black/[0.025] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] focus-visible:ring-offset-2"
          >
            Hoje
          </button>

          {/* Period navigation */}
          <div className="flex h-10 min-w-0 flex-1 items-center rounded-xl border border-black/[0.08] bg-white p-1 sm:flex-none">
            <button
              type="button"
              onClick={onPreviousPeriod}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-black/55 transition-colors hover:bg-black/[0.04] hover:text-[#002950] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655]"
              aria-label={labels.previous}
              title={labels.previous}
            >
              <ChevronLeft
                size={17}
                aria-hidden="true"
              />
            </button>

            <div
              aria-live="polite"
              aria-atomic="true"
              className="min-w-0 flex-1 select-none px-2 text-center text-sm font-semibold capitalize text-[#002950] sm:min-w-[180px] sm:flex-none"
            >
              {periodLabel}
            </div>

            <button
              type="button"
              onClick={onNextPeriod}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-black/55 transition-colors hover:bg-black/[0.04] hover:text-[#002950] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655]"
              aria-label={labels.next}
              title={labels.next}
            >
              <ChevronRight
                size={17}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* View selector */}
        <div
          role="group"
          aria-label="Visualização do calendário"
          className="flex w-full items-center rounded-xl border border-black/[0.08] bg-white p-1 sm:w-auto"
        >
          {viewOptions.map((option) => {
            const isActive = view === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onViewChange(option.value)}
                aria-pressed={isActive}
                className={`h-8 flex-1 rounded-lg px-3 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] sm:min-w-[68px] sm:flex-none ${
                  isActive
                    ? "bg-[#002950] text-white"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-[#002950]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search */}
      <label className="relative block w-full lg:w-[280px]">
        <span className="sr-only">
          Pesquisar eventos
        </span>

        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-black/45"
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
          placeholder="Pesquisar eventos..."
          autoComplete="off"
          className="h-10 w-full rounded-xl border border-black/[0.08] bg-white pl-10 pr-3 text-sm text-[#002950] outline-none transition-colors placeholder:text-black/45 focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20"
        />
      </label>
    </div>
  );
}
