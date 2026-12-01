
"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
    Briefcase,
    CalendarDays,
    ChevronDown,
    ChevronUp,
    Clock3,
    Flag,
    HardHat,
    ListChecks,
    MapPin,
    Send,
    type LucideIcon,
} from "lucide-react";

import type { CalendarEvent } from "../types";
import {
    KIND_LABELS,
    TIME_ZONE_LABEL,
    collectEvents,
    formatDayNumber,
    formatLongDate,
    formatTime,
    formatWeekdayShort,
    getDateKey,
    getMinutesOfDay,
    getVisibleRange,
    occursOn,
    positionEvents,
    type EventKind,
    type PositionedEvent,
} from "../utils";

type Props = {
    date: Date;
    eventsByDate: Map<string, CalendarEvent[]>;
    onSelectEvent: (event: CalendarEvent) => void;
};

/* -------------------------------------------------------------------------- */
/* Layout constants                                                           */
/* -------------------------------------------------------------------------- */

const HOUR_HEIGHT = 88;
const TIMELINE_PADDING = 12;
const MIN_EVENT_HEIGHT = 24;
const COMPACT_HEIGHT = 40;
const DETAILED_HEIGHT = 52;

const pluralRules = new Intl.PluralRules("pt-PT");

const EVENT_NOUN: Record<string, string> = {
    one: "evento",
    other: "eventos",
};

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

type EventStyle = {
    container: string;
    title: string;
    time: string;
};

const EVENT_STYLES: Record<EventKind, EventStyle> = {
    project: {
        container: "border-l-brand-navy bg-brand-navy/[0.07]",
        title: "text-brand-navy",
        time: "text-brand-navy/75",
    },
    task: {
        container: "border-l-brand-gold bg-brand-gold/[0.12]",
        title: "text-brand-gold-dark",
        time: "text-brand-gold-dark/80",
    },
    deadline: {
        container: "border-l-red-500 bg-red-50",
        title: "text-red-800",
        time: "text-red-700/80",
    },
    site_visit: {
        container: "border-l-emerald-600 bg-emerald-50",
        title: "text-emerald-900",
        time: "text-emerald-800/75",
    },
    submission: {
        container: "border-l-violet-500 bg-violet-50",
        title: "text-violet-900",
        time: "text-violet-800/75",
    },
    other: {
        container: "border-l-sky-600 bg-sky-50",
        title: "text-sky-900",
        time: "text-sky-800/75",
    },
};

const CANCELLED_EVENT_STYLE: EventStyle = {
    container: "border-l-neutral-400 bg-neutral-100",
    title: "text-neutral-500",
    time: "text-neutral-500",
};

const EVENT_ICONS: Record<EventKind, LucideIcon> = {
    project: Briefcase,
    task: ListChecks,
    deadline: Flag,
    site_visit: HardHat,
    submission: Send,
    other: CalendarDays,
};

const FOCUS_RING =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy focus-visible:ring-offset-1";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function useNow(intervalMs = 60_000): Date | null {
    const [now, setNow] = useState<Date | null>(null);

    useEffect(() => {
        setNow(new Date());

        const id = window.setInterval(
            () => setNow(new Date()),
            intervalMs,
        );

        return () => window.clearInterval(id);
    }, [intervalMs]);

    return now;
}

function isCancelled(event: PositionedEvent): boolean {
    return event.event.source.status === "cancelled";
}

function getEventStyle(event: PositionedEvent): EventStyle {
    return isCancelled(event)
        ? CANCELLED_EVENT_STYLE
        : EVENT_STYLES[event.event.kind];
}

function getRangeLabel(item: PositionedEvent): string {
    const from = item.continuesBefore ? "…" : formatTime(item.start);
    const to = item.continuesAfter ? "…" : formatTime(item.end);

    return `${from} – ${to}`;
}

function getAriaLabel(item: PositionedEvent): string {
    const { event } = item;
    const parts = [event.title, KIND_LABELS[event.kind]];

    if (item.continuesBefore && item.continuesAfter) {
        parts.push("continua durante o dia todo");
    } else if (item.continuesBefore) {
        parts.push(`continuação, termina às ${formatTime(item.end)}`);
    } else if (item.continuesAfter) {
        parts.push(
            `começa às ${formatTime(item.start)}, continua no dia seguinte`,
        );
    } else {
        parts.push(
            `das ${formatTime(item.start)} às ${formatTime(item.end)}`,
        );
    }

    if (event.location) parts.push(event.location);

    if (isCancelled(item)) {
        parts.push("evento cancelado");
    }

    return parts.join(". ");
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function CalendarDayView({
    date,
    eventsByDate,
    onSelectEvent,
}: Props) {
    const headingId = useId();
    const scrollRef = useRef<HTMLDivElement>(null);
    const now = useNow();

    const dateKey = getDateKey(date);
    const isToday = now !== null && dateKey === getDateKey(now);
    const nowMinutes = isToday && now ? getMinutesOfDay(now) : null;

    // Preserve the original CalendarEvent through event.source.
    const allEvents = useMemo(
        () => collectEvents(eventsByDate),
        [eventsByDate],
    );

    const dayEvents = useMemo(
        () => allEvents.filter((event) => occursOn(event, dateKey)),
        [allEvents, dateKey],
    );

    const allDayEvents = useMemo(
        () => dayEvents.filter((event) => event.allDay),
        [dayEvents],
    );

    const positionedEvents = useMemo(
        () => positionEvents(dayEvents, dateKey),
        [dayEvents, dateKey],
    );

    const { startHour, endHour } = useMemo(
        () => getVisibleRange(positionedEvents),
        [positionedEvents],
    );

    const startMinute = startHour * 60;
    const endMinute = endHour * 60;
    const hourCount = endHour - startHour;
    const totalHeight = hourCount * HOUR_HEIGHT;

    const minuteToY = (minutes: number) =>
        ((minutes - startMinute) / 60) * HOUR_HEIGHT;

    const showNowLine =
        nowMinutes !== null &&
        nowMinutes >= startMinute &&
        nowMinutes <= endMinute;

    const firstEventStart = positionedEvents[0]?.start ?? null;

    useEffect(() => {
        const container = scrollRef.current;
        if (!container) return;

        let target: number | null = firstEventStart;

        if (isToday) {
            const current = getMinutesOfDay(new Date());

            if (current >= startMinute && current <= endMinute) {
                target = current;
            }
        }

        container.scrollTop =
            target === null
                ? 0
                : Math.max(
                      0,
                      ((target - startMinute) / 60) * HOUR_HEIGHT -
                          HOUR_HEIGHT / 2,
                  );
    }, [dateKey, isToday, firstEventStart, startMinute, endMinute]);

    const eventNoun =
        EVENT_NOUN[pluralRules.select(dayEvents.length)] ??
        EVENT_NOUN.other;

    return (
        <section
            aria-labelledby={headingId}
            className="overflow-hidden rounded-2xl border border-black/[0.07] bg-white"
        >
            {/* Day heading */}
            <div className="flex flex-col gap-3 border-b border-black/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div
                        className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${
                            isToday
                                ? "bg-brand-navy text-white"
                                : "bg-surface-soft text-brand-navy"
                        }`}
                        aria-hidden="true"
                    >
                        <span className="text-[10px] font-semibold uppercase">
                            {formatWeekdayShort(date)}
                        </span>

                        <span className="text-lg font-semibold leading-none">
                            {formatDayNumber(date)}
                        </span>
                    </div>

                    <div className="min-w-0">
                        <h3
                            id={headingId}
                            className="truncate text-sm font-semibold capitalize text-ink"
                        >
                            {formatLongDate(date)}
                        </h3>

                        <p className="mt-0.5 text-xs text-ink-soft">
                            {dayEvents.length} {eventNoun}
                            {isToday && " · Hoje"}
                        </p>
                    </div>
                </div>
            </div>

            {/* All-day events */}
            {allDayEvents.length > 0 && (
                <div className="grid grid-cols-[64px_minmax(0,1fr)] border-b border-black/[0.06]">
                    <div className="flex items-start justify-end border-r border-black/[0.06] px-3 py-3">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                            Dia todo
                        </span>
                    </div>

                    <ul className="space-y-1.5 p-3">
                        {allDayEvents.map((event) => {
                            const cancelled =
                                event.source.status === "cancelled";

                            const style = cancelled
                                ? CANCELLED_EVENT_STYLE
                                : EVENT_STYLES[event.kind];

                            const Icon = EVENT_ICONS[event.kind];

                            return (
                                <li key={event.key}>
                                    <button
                                        type="button"
                                        onClick={() => onSelectEvent(event.source)}
                                        aria-label={
                                            cancelled
                                                ? `${event.title}. ${KIND_LABELS[event.kind]}. Dia todo. Cancelada`
                                                : `${event.title}. ${KIND_LABELS[event.kind]}. Dia todo`
                                        }
                                        title={
                                            cancelled
                                                ? `${event.title} — Cancelada`
                                                : event.title
                                        }
                                        className={`flex w-full min-w-0 items-center gap-2 rounded-md border-l-[3px] px-3 py-2 text-left transition-colors hover:brightness-[0.98] ${FOCUS_RING} ${style.container}`}
                                    >
                                        <Icon
                                            size={12}
                                            aria-hidden="true"
                                            className={`shrink-0 ${style.time}`}
                                        />

                                        <span
                                            className={`min-w-0 flex-1 truncate text-xs font-semibold ${style.title} ${
                                                cancelled
                                                    ? "line-through decoration-neutral-400"
                                                    : ""
                                            }`}
                                        >
                                            {event.title}
                                        </span>

                                        {cancelled ? (
                                            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-neutral-500">
                                                Cancelada
                                            </span>
                                        ) : (
                                            <span
                                                className={`shrink-0 text-[10px] font-medium ${style.time}`}
                                            >
                                                {KIND_LABELS[event.kind]}
                                            </span>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {/* Timeline */}
            <div ref={scrollRef} className="max-h-[640px] overflow-auto">
                <div className="grid min-w-[560px] grid-cols-[64px_minmax(0,1fr)]">
                    {/* Hour labels */}
                    <div
                        className="border-r border-black/[0.06]"
                        style={{
                            paddingTop: TIMELINE_PADDING,
                            paddingBottom: TIMELINE_PADDING,
                        }}
                        aria-hidden="true"
                    >
                        <div
                            className="relative"
                            style={{ height: totalHeight }}
                        >
                            {Array.from(
                                { length: hourCount + 1 },
                                (_, index) => {
                                    const hour = startHour + index;

                                    return (
                                        <span
                                            key={hour}
                                            className={`absolute right-3 -translate-y-1/2 text-[11px] tabular-nums ${
                                                index === 0
                                                    ? "font-bold text-brand-navy"
                                                    : "font-semibold text-ink-muted"
                                            }`}
                                            style={{
                                                top: index * HOUR_HEIGHT,
                                            }}
                                        >
                                            {formatTime(hour * 60)}
                                        </span>
                                    );
                                },
                            )}
                        </div>
                    </div>

                    <div
                        style={{
                            paddingTop: TIMELINE_PADDING,
                            paddingBottom: TIMELINE_PADDING,
                        }}
                    >
                        <div
                            className="relative"
                            style={{ height: totalHeight }}
                        >
                            {/* Hour lines */}
                            {Array.from(
                                { length: hourCount + 1 },
                                (_, index) => (
                                    <div
                                        key={`hour-${index}`}
                                        aria-hidden="true"
                                        className={`absolute left-0 right-0 border-t ${
                                            index === 0
                                                ? "border-t-2 border-black/25"
                                                : "border-black/[0.07]"
                                        }`}
                                        style={{
                                            top: index * HOUR_HEIGHT,
                                        }}
                                    />
                                ),
                            )}

                            {/* Half-hour lines */}
                            {Array.from(
                                { length: hourCount },
                                (_, index) => (
                                    <div
                                        key={`half-${index}`}
                                        aria-hidden="true"
                                        className="absolute left-0 right-0 border-t border-dashed border-black/[0.035]"
                                        style={{
                                            top:
                                                index * HOUR_HEIGHT +
                                                HOUR_HEIGHT / 2,
                                        }}
                                    />
                                ),
                            )}

                            {/* Events */}
                            <div role="list" aria-label="Eventos do dia">
                                {positionedEvents.map((item) => {
                                    const { event } = item;

                                    const cancelled = isCancelled(item);
                                    const style = getEventStyle(item);
                                    const Icon = EVENT_ICONS[event.kind];

                                    const top = minuteToY(item.start);

                                    const height = Math.max(
                                        ((item.end - item.start) / 60) *
                                            HOUR_HEIGHT,
                                        MIN_EVENT_HEIGHT,
                                    );

                                    const columnWidth = 100 / item.columns;
                                    const left = columnWidth * item.column;
                                    const width = columnWidth * item.span;

                                    const compact = height < COMPACT_HEIGHT;
                                    const detailed = height >= DETAILED_HEIGHT;

                                    return (
                                        <div
                                            key={`${event.key}:${item.start}`}
                                            role="listitem"
                                            className="absolute z-10"
                                            style={{
                                                top: `${top}px`,
                                                height: `${height}px`,
                                                left: `calc(${left}% + 2px)`,
                                                width: `calc(${width}% - 4px)`,
                                            }}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onSelectEvent(event.source)
                                                }
                                                aria-label={getAriaLabel(item)}
                                                title={
                                                    cancelled
                                                        ? `${event.title} · Cancelada`
                                                        : `${event.title} · ${KIND_LABELS[event.kind]}`
                                                }
                                                className={`relative block h-full w-full overflow-hidden rounded-md border-l-[3px] text-left transition-colors hover:brightness-[0.98] ${FOCUS_RING} ${style.container} ${
                                                    item.continuesBefore
                                                        ? "rounded-t-none"
                                                        : ""
                                                } ${
                                                    item.continuesAfter
                                                        ? "rounded-b-none"
                                                        : ""
                                                } ${
                                                    compact
                                                        ? "px-2 py-0.5"
                                                        : "px-2.5 py-1.5"
                                                }`}
                                            >
                                                {item.continuesBefore && (
                                                    <ChevronUp
                                                        size={12}
                                                        aria-hidden="true"
                                                        className={`absolute right-1 top-0.5 ${style.time}`}
                                                    />
                                                )}

                                                {item.continuesAfter && (
                                                    <ChevronDown
                                                        size={12}
                                                        aria-hidden="true"
                                                        className={`absolute bottom-0.5 right-1 ${style.time}`}
                                                    />
                                                )}

                                                {compact ? (
                                                    <span className="flex h-full min-w-0 items-center gap-1.5 truncate pr-3 text-xs leading-4">
                                                        <Icon
                                                            size={11}
                                                            aria-hidden="true"
                                                            className={`shrink-0 ${style.time}`}
                                                        />

                                                        <span
                                                            className={`shrink-0 text-[10px] font-medium tabular-nums ${style.time}`}
                                                        >
                                                            {item.continuesBefore
                                                                ? "…"
                                                                : formatTime(item.start)}
                                                        </span>

                                                        <span
                                                            className={`min-w-0 truncate font-semibold ${style.title} ${
                                                                cancelled
                                                                    ? "line-through decoration-neutral-400"
                                                                    : ""
                                                            }`}
                                                        >
                                                            {event.title}
                                                        </span>
                                                    </span>
                                                ) : (
                                                    <>
                                                        <span className="flex min-w-0 items-center gap-1.5 pr-3 text-xs font-semibold leading-4">
                                                            <Icon
                                                                size={12}
                                                                aria-hidden="true"
                                                                className={`shrink-0 ${style.time}`}
                                                            />

                                                            <span
                                                                className={`min-w-0 truncate ${style.title} ${
                                                                    cancelled
                                                                        ? "line-through decoration-neutral-400"
                                                                        : ""
                                                                }`}
                                                            >
                                                                {event.title}
                                                            </span>
                                                        </span>

                                                        <span
                                                            className={`mt-0.5 flex items-center gap-1 text-[10px] font-medium tabular-nums ${style.time}`}
                                                        >
                                                            <Clock3
                                                                size={11}
                                                                aria-hidden="true"
                                                            />
                                                            {getRangeLabel(item)}
                                                        </span>

                                                        {cancelled && (
                                                            <span className="mt-1 block truncate text-[9px] font-bold uppercase tracking-wide text-neutral-500">
                                                                Cancelada
                                                            </span>
                                                        )}

                                                        {!cancelled &&
                                                            detailed &&
                                                            event.location && (
                                                                <span
                                                                    className={`mt-1 flex items-center gap-1 truncate text-[10px] ${style.time}`}
                                                                >
                                                                    <MapPin
                                                                        size={10}
                                                                        aria-hidden="true"
                                                                        className="shrink-0"
                                                                    />
                                                                    <span className="truncate">
                                                                        {event.location}
                                                                    </span>
                                                                </span>
                                                            )}
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Current-time indicator */}
                            {showNowLine && nowMinutes !== null && (
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-0 right-0 z-20"
                                    style={{
                                        top: minuteToY(nowMinutes),
                                    }}
                                >
                                    <span className="absolute -left-1 -top-[5px] h-2.5 w-2.5 rounded-full bg-red-500" />
                                    <div className="h-px bg-red-500" />
                                </div>
                            )}

                            {dayEvents.length === 0 && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="text-center">
                                        <p className="text-sm font-medium text-ink-muted">
                                            Sem eventos para este dia
                                        </p>

                                        <p className="mt-1 text-xs text-ink-faint">
                                            Não existem eventos registados nesta data
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="border-t border-black/[0.06] px-4 py-2.5 text-right">
                <span className="text-[10px] font-medium text-ink-faint">
                    Horário de Angola ({TIME_ZONE_LABEL})
                </span>
            </div>
        </section>
    );
}
