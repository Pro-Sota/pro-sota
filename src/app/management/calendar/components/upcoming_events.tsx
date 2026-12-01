
"use client";

import {
  CalendarDays,
  ChevronRight,
  Clock3,
} from "lucide-react";

import type { CalendarEvent } from "../types";
import { eventStyles } from "../constants";

type Props = {
  events: CalendarEvent[];
  onSelectDate: (date: string) => void;
};

function formatEventDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "Data inválida";
  }

  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Africa/Luanda",
    day: "numeric",
    month: "short",
  }).format(date);
}

function getEventTime(event: CalendarEvent): string {
  if (event.all_day) return "Dia inteiro";

  if (event.time) return event.time;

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

export default function UpcomingEvents({
  events,
  onSelectDate,
}: Props) {
  return (
    <section className="rounded-2xl border border-black/[0.06] bg-white">
      {/* Header */}
      <div className="border-b border-black/[0.06] px-5 py-4">
        <h2 className="text-sm font-semibold text-[#002950]">
          Próximos eventos
        </h2>

        <p className="mt-0.5 text-xs text-black/55">
          Os próximos eventos do calendário
        </p>
      </div>

      {/* Empty state */}
      {events.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <CalendarDays
            size={20}
            aria-hidden="true"
            className="mx-auto text-black/30"
          />

          <p className="mt-2 text-sm text-black/60">
            Não existem próximos eventos.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.06]">
          {events.map((event) => {
            const style = eventStyles[event.type];

            return (
              <button
                key={`${event.source}:${event.id}`}
                type="button"
                onClick={() => onSelectDate(event.date)}
                aria-label={`Ver ${event.title} no dia ${formatEventDate(event.date)}`}
                className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-black/[0.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#BD9655]"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F7F5]">
                  <Clock3
                    size={16}
                    aria-hidden="true"
                    className="text-[#002950]"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#002950]">
                    {event.title}
                  </p>

                  <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-black/55">
                    <span>{formatEventDate(event.date)}</span>

                    <span aria-hidden="true">·</span>

                    <span>{getEventTime(event)}</span>
                  </div>

                  <span
                    className={`mt-1.5 inline-flex rounded-md border px-2 py-0.5 text-[10px] font-medium ${style.className}`}
                  >
                    {style.label}
                  </span>
                </div>

                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-black/35"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
