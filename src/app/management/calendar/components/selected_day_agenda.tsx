
"use client";

import {
  CalendarPlus,
  ChevronRight,
  Clock3,
  X,
} from "lucide-react";

import type { CalendarEvent } from "../types";

type Props = {
  selectedDate: string | null;
  selectedEvents: CalendarEvent[];
  onClear: () => void;
  onAddEvent: () => void;
  onSelectEvent?: (event: CalendarEvent) => void;
};

function formatSelectedDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) {
    return "Data inválida";
  }

  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Africa/Luanda",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function getEventTime(event: CalendarEvent): string {
  if (event.all_day) {
    return "Dia inteiro";
  }

  if (event.time) {
    return event.time;
  }

  if (event.start_at) {
    const date = new Date(event.start_at);

    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("pt-PT", {
        timeZone: "Africa/Luanda",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(date);
    }
  }

  return "Sem hora definida";
}

export default function SelectedDayAgenda({
  selectedDate,
  selectedEvents,
  onClear,
  onAddEvent,
  onSelectEvent,
}: Props) {
  if (!selectedDate) {
    return (
      <section className="rounded-2xl border border-black/[0.06] bg-white p-5">
        <p className="text-sm text-black/60">
          Seleccione um dia para consultar os eventos.
        </p>
      </section>
    );
  }

  const label = formatSelectedDate(selectedDate);

  return (
    <section
      aria-label="Agenda do dia seleccionado"
      className="rounded-2xl border border-black/[0.06] bg-white"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
            Agenda
          </p>

          <h2 className="mt-1 text-sm font-semibold capitalize text-[#002950]">
            {label}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="flex size-8 items-center justify-center rounded-lg text-black/50 transition-colors hover:bg-black/[0.04] hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655]"
          aria-label="Limpar dia seleccionado"
          title="Limpar selecção"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="p-5">
        {selectedEvents.length === 0 ? (
          <div className="py-4 text-center">
            <p className="text-sm text-black/60">
              Não existem eventos neste dia.
            </p>

            <button
              type="button"
              onClick={onAddEvent}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#002950] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#003968] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] focus-visible:ring-offset-2"
            >
              <CalendarPlus size={15} />
              Adicionar evento
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {selectedEvents.map((event) => {
                const content = (
                  <>
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F7F7F5]">
                      <Clock3
                        size={15}
                        className="text-[#002950]"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#002950]">
                        {event.title}
                      </p>

                      <p className="mt-0.5 truncate text-xs text-black/55">
                        {getEventTime(event)}
                        {event.project ? ` · ${event.project}` : ""}
                      </p>
                    </div>

                    <ChevronRight
                      size={15}
                      className="shrink-0 text-black/35"
                    />
                  </>
                );

                return onSelectEvent ? (
                  <button
                    key={`${event.source}:${event.id}`}
                    type="button"
                    onClick={() => onSelectEvent(event)}
                    className="flex w-full items-center gap-3 rounded-xl border border-black/[0.06] p-3 text-left transition-colors hover:bg-black/[0.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655]"
                    aria-label={`Consultar evento: ${event.title}`}
                  >
                    {content}
                  </button>
                ) : (
                  <div
                    key={`${event.source}:${event.id}`}
                    className="flex items-center gap-3 rounded-xl border border-black/[0.06] p-3"
                  >
                    {content}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onAddEvent}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#002950] transition-colors hover:text-[#BD9655] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] focus-visible:ring-offset-2"
            >
              <CalendarPlus size={15} />
              Adicionar evento
            </button>
          </>
        )}
      </div>
    </section>
  );
}
