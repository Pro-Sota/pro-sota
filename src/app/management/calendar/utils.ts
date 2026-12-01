import { CalendarEvent } from "./types";

export function formatDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);

    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const date = new Date(year, month - 1, day, 12);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

export function getCalendarDays(date: Date): Date[] {
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;

    const gridStart = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 42 }, (_, index) => {
        const day = new Date(gridStart);
        day.setDate(gridStart.getDate() + index);

        return day;
    });
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

export const TIME_ZONE = "Africa/Luanda";
export const DEFAULT_START_HOUR = 8;
export const DEFAULT_END_HOUR = 17;

const MINUTES_PER_DAY = 24 * 60;
const MIN_DURATION = 15;
const DEFAULT_START_MIN = DEFAULT_START_HOUR * 60;
const DEFAULT_END_MIN = DEFAULT_END_HOUR * 60;

// Angola (WAT) has a fixed UTC+1 offset and no daylight saving time, so a
// constant offset is safe for timestamps that arrive without one.
const LOCAL_UTC_OFFSET = "+01:00";

/* -------------------------------------------------------------------------- */
/* Formatters (created once, they are expensive to construct)                 */
/* -------------------------------------------------------------------------- */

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

const longDateFormatter = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
});

const weekdayShortFormatter = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    weekday: "short",
});

const dayNumberFormatter = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    day: "2-digit",
});

function getTimeZoneLabel(): string {
    try {
        const part = (style: "short" | "shortOffset") =>
            new Intl.DateTimeFormat("pt-PT", {
                timeZone: TIME_ZONE,
                timeZoneName: style,
            })
                .formatToParts(new Date())
                .find((p) => p.type === "timeZoneName")?.value;

        const name = part("short");
        const offset = part("shortOffset")?.replace("GMT", "UTC");

        return (
            [
                name && !/^(GMT|UTC)/.test(name) ? name : undefined,
                offset,
            ]
                .filter(Boolean)
                .join(" · ") || TIME_ZONE
        );
    } catch {
        return TIME_ZONE;
    }
}

export const TIME_ZONE_LABEL = getTimeZoneLabel();

export function formatLongDate(date: Date): string {
    return longDateFormatter.format(date);
}

/** "ter." -> "ter" (pt-PT output varies by ICU version). */
export function formatWeekdayShort(date: Date): string {
    return weekdayShortFormatter.format(date).replace(/[.,]/g, "").trim();
}

export function formatDayNumber(date: Date): string {
    return dayNumberFormatter.format(date);
}

export function formatTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/* -------------------------------------------------------------------------- */
/* Date / time parsing                                                        */
/* -------------------------------------------------------------------------- */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const NAIVE_DATETIME =
    /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
const LOCAL_TIME = /^(\d{1,2}):(\d{2})/;

/**
 * Parses a timestamp. Values without an offset ("2026-12-01T09:30:00") are
 * treated as Luanda time instead of the viewer's browser time zone.
 */
function parseInstant(value: string): Date | null {
    const trimmed = value.trim();
    const iso = NAIVE_DATETIME.test(trimmed)
        ? `${trimmed.replace(" ", "T")}${LOCAL_UTC_OFFSET}`
        : trimmed;

    const parsed = new Date(iso);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** "YYYY-MM-DD" of an instant, in Luanda time. */
export function getDateKey(date: Date): string {
    const parts = dateKeyFormatter.formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value;

    return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Minutes since midnight of an instant, in Luanda time. */
export function getMinutesOfDay(date: Date): number {
    const parts = timeFormatter.formatToParts(date);
    const get = (type: string) =>
        Number(parts.find((p) => p.type === type)?.value);

    return get("hour") * 60 + get("minute");
}

function shiftDateKey(key: string, days: number): string {
    const [year, month, day] = key.split("-").map(Number);

    return new Date(Date.UTC(year, month - 1, day + days))
        .toISOString()
        .slice(0, 10);
}

function toDateKey(value?: string | null): string | null {
    if (!value) return null;

    // Date-only values are kept as-is: no timezone conversion.
    if (DATE_ONLY.test(value)) return value;

    const parsed = parseInstant(value);

    return parsed ? getDateKey(parsed) : null;
}

function toMinutes(value?: string | null): number | null {
    if (!value || DATE_ONLY.test(value)) return null;

    // Local time value, e.g. "09:30".
    const match = value.match(LOCAL_TIME);

    if (match) {
        const hours = Number(match[1]);
        const minutes = Number(match[2]);

        if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
            return hours * 60 + minutes;
        }
    }

    // Timestamp: convert the instant to Luanda time.
    const parsed = parseInstant(value);

    return parsed ? getMinutesOfDay(parsed) : null;
}

/* -------------------------------------------------------------------------- */
/* Event normalization                                                        */
/* -------------------------------------------------------------------------- */

export type EventKind =
    | "project"
    | "task"
    | "deadline"
    | "site_visit"
    | "submission"
    | "other";

const KNOWN_KINDS: Exclude<EventKind, "other">[] = [
    "project",
    "task",
    "deadline",
    "site_visit",
    "submission",
];

export const KIND_LABELS: Record<EventKind, string> = {
    project: "Projeto",
    task: "Tarefa",
    deadline: "Prazo",
    site_visit: "Visita ao local",
    submission: "Submissão",
    other: "Evento",
};

export function resolveKind(event: CalendarEvent): EventKind {
    const normalized = String(event.source || event.type || "")
        .toLowerCase()
        .trim()
        .replace(/[\s-]+/g, "_");

    const exact = KNOWN_KINDS.find((kind) => kind === normalized);
    if (exact) return exact;

    // Fallback for variants such as "project_milestone".
    return KNOWN_KINDS.find((kind) => normalized.includes(kind)) ?? "other";
}

export type NormalizedEvent = {
    /** Original event, handed back to `onSelectEvent`. */
    source: CalendarEvent;
    key: string;
    title: string;
    kind: EventKind;
    /** "YYYY-MM-DD" (Luanda). Compared lexicographically, which is safe for ISO dates. */
    startDate: string;
    endDate: string;
    /** Minutes since midnight, or null when unknown. */
    startMin: number | null;
    endMin: number | null;
    allDay: boolean;
    location: string | null;
};

export function normalizeEvent(
    event: CalendarEvent,
    fallbackDate: string | null = null,
): NormalizedEvent | null {
    const startDate =
        toDateKey(event.startDate) ??
        toDateKey(event.start_at) ??
        toDateKey(event.date) ??
        fallbackDate;

    if (!startDate) return null;

    const kind = resolveKind(event);
    const allDay = Boolean(event.all_day || (!event.time && !event.start_at));

    let endDate =
        toDateKey(event.endDate) ?? toDateKey(event.end_at) ?? startDate;
    let endMin = toMinutes(event.end_at);

    // Guard against end-before-start data.
    if (endDate < startDate) endDate = startDate;

    // An event ending exactly at 00:00 of a later day ends the day before.
    if (!allDay && endDate > startDate && endMin === 0) {
        endDate = shiftDateKey(endDate, -1);
        endMin = MINUTES_PER_DAY;
    }

    return {
        source: event,
        key: `${kind}:${event.id}:${startDate}`,
        title: event.title,
        kind,
        startDate,
        endDate,
        startMin: toMinutes(event.time) ?? toMinutes(event.start_at),
        endMin,
        allDay,
        location: event.location || null,
    };
}

/**
 * Flattens the date buckets into one de-duplicated list. The event's own
 * start/end dates are the single source of truth for which days it occupies;
 * the bucket key is only a fallback for events without dates.
 */
export function collectEvents(
    eventsByDate: Map<string, CalendarEvent[]>,
): NormalizedEvent[] {
    const seen = new Map<string, NormalizedEvent>();

    for (const [bucketKey, events] of eventsByDate) {
        for (const event of events) {
            const normalized = normalizeEvent(event, bucketKey);

            if (normalized && !seen.has(normalized.key)) {
                seen.set(normalized.key, normalized);
            }
        }
    }

    return Array.from(seen.values());
}

export function occursOn(event: NormalizedEvent, dateKey: string): boolean {
    return event.startDate <= dateKey && dateKey <= event.endDate;
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

export type PositionedEvent = {
    event: NormalizedEvent;
    /** Minutes since midnight. */
    start: number;
    end: number;
    column: number;
    columns: number;
    /** Number of columns this event can occupy (expands into free space). */
    span: number;
    continuesBefore: boolean;
    continuesAfter: boolean;
};

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

function overlaps(a: PositionedEvent, b: PositionedEvent): boolean {
    return a.start < b.end && b.start < a.end;
}

function layoutCluster(cluster: PositionedEvent[]): void {
    const columnEnds: number[] = [];

    for (const item of cluster) {
        let column = columnEnds.findIndex((end) => end <= item.start);

        if (column === -1) {
            column = columnEnds.length;
            columnEnds.push(item.end);
        } else {
            columnEnds[column] = item.end;
        }

        item.column = column;
    }

    const columns = Math.max(columnEnds.length, 1);

    for (const item of cluster) {
        item.columns = columns;
        item.span = 1;

        // Expand to the right while the next columns are free.
        for (let c = item.column + 1; c < columns; c++) {
            const blocked = cluster.some(
                (other) =>
                    other !== item && other.column === c && overlaps(item, other),
            );

            if (blocked) break;
            item.span++;
        }
    }
}

export function positionEvents(
    events: NormalizedEvent[],
    dateKey: string,
): PositionedEvent[] {
    const segments: PositionedEvent[] = [];

    for (const event of events) {
        if (event.allDay || !occursOn(event, dateKey)) continue;

        const isFirstDay = event.startDate === dateKey;
        const isLastDay = event.endDate === dateKey;

        let start = isFirstDay
            ? (event.startMin ?? DEFAULT_START_MIN)
            : DEFAULT_START_MIN;

        let end = isLastDay
            ? (event.endMin ?? start + 60)
            : Math.max(DEFAULT_END_MIN, start + MIN_DURATION);

        if (!isFirstDay) start = Math.min(start, end - MIN_DURATION);

        // Clamp to the day, and enforce a minimum duration (zero-length
        // events, end-before-start and midnight crossings all end up here).
        start = clamp(start, 0, MINUTES_PER_DAY - MIN_DURATION);
        end = clamp(Math.max(end, start + MIN_DURATION), start + MIN_DURATION, MINUTES_PER_DAY);

        segments.push({
            event,
            start,
            end,
            column: 0,
            columns: 1,
            span: 1,
            continuesBefore: !isFirstDay,
            continuesAfter: !isLastDay,
        });
    }

    // Earlier first; for equal starts, longer first.
    segments.sort((a, b) => a.start - b.start || b.end - a.end);

    let cluster: PositionedEvent[] = [];
    let clusterEnd = -1;

    for (const segment of segments) {
        if (cluster.length > 0 && segment.start >= clusterEnd) {
            layoutCluster(cluster);
            cluster = [];
            clusterEnd = -1;
        }

        cluster.push(segment);
        clusterEnd = Math.max(clusterEnd, segment.end);
    }

    if (cluster.length > 0) layoutCluster(cluster);

    return segments;
}

/**
 * Visible hour range: the default working hours, widened to include any event
 * that falls outside of them so that nothing disappears.
 */
export function getVisibleRange(items: PositionedEvent[]): {
    startHour: number;
    endHour: number;
} {
    let startHour = DEFAULT_START_HOUR;
    let endHour = DEFAULT_END_HOUR;

    for (const item of items) {
        startHour = Math.min(startHour, Math.floor(item.start / 60));
        endHour = Math.max(endHour, Math.ceil(item.end / 60));
    }

    return { startHour, endHour };
}