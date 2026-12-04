import { getCalendarContacts } from "@/services/calendar_contacts";
import {
    getCalendarEvents,
    getCalendarRangeEvents,
} from "@/services/calendar";
import { requireUser } from "@/app/lib/supabase/auth";

import CalendarPageInit from "./calendar";

const TIME_ZONE = "Africa/Luanda";

type RelatedTask = {
    task_id?: string | null;
    title?: string | null;
    project_id?: string | null;
    start_date?: string | null;
    due_date?: string | null;
    status?: string | null;
    priority?: string | null;
};

function validateDateOnly(date: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

    if (!match) {
        return false;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const value = new Date(Date.UTC(year, month - 1, day));

    return (
        value.getUTCFullYear() === year &&
        value.getUTCMonth() === month - 1 &&
        value.getUTCDate() === day
    );
}

function formatDate(date: string) {
    // SQL DATE: preserve the calendar date without timezone conversion.
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        if (!validateDateOnly(date)) {
            throw new Error(`Invalid calendar date: ${date}`);
        }

        return date;
    }

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) {
        throw new Error(`Invalid calendar date: ${date}`);
    }

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(value);

    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    if (!year || !month || !day) {
        throw new Error(`Unable to format date: ${date}`);
    }

    return `${year}-${month}-${day}`;
}

function formatTime(date: string) {
    const value = new Date(date);

    if (Number.isNaN(value.getTime())) {
        throw new Error(`Invalid calendar time: ${date}`);
    }

    return new Intl.DateTimeFormat("pt-AO", {
        timeZone: TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).format(value);
}

export default async function CalendarPage() {
    const [dbEvents, rangeEvents, contacts, userInfo] =
        await Promise.all([
            getCalendarEvents(),
            getCalendarRangeEvents(),
            getCalendarContacts(),
            requireUser(),
        ]);

    const events = dbEvents.map((event) => {
        /*
         * The task relation is the source of truth for task ownership.
         * In particular, a task with project_id = null is personal even if
         * its calendar event has a different event_type such as "deadline".
         */
        const task = (event.task ?? null) as RelatedTask | null;
        const taskId = task?.task_id ?? event.task_id ?? null;
        const isTaskEvent = Boolean(task && taskId);

        const taskHasProjectRelation =
            Boolean(task) &&
            Object.prototype.hasOwnProperty.call(task, "project_id");

        const taskProjectId = taskHasProjectRelation
            ? task?.project_id ?? null
            : event.project_id ?? event.project?.project_id ?? null;

        const taskScope: "project" | "personal" | "unknown" | null =
            isTaskEvent
                ? taskHasProjectRelation
                    ? taskProjectId
                        ? "project"
                        : "personal"
                    : taskProjectId
                        ? "project"
                        : "unknown"
                : null;

        const projectId = isTaskEvent
            ? taskScope === "project"
                ? taskProjectId ?? undefined
                : undefined
            : event.project?.project_id ??
              event.project_id ??
              undefined;

        const projectName = isTaskEvent
            ? taskScope === "project"
                ? event.project?.title ?? undefined
                : undefined
            : event.project?.title ?? undefined;

        const isProjectEvent =
            !isTaskEvent &&
            Boolean(
                event.project_id &&
                event.project &&
                (
                    event.event_type === "project" ||
                    event.event_type === "deadline"
                )
            );

        const date = formatDate(event.start_at);

        let startDate = date;
        let endDate = date;

        if (isTaskEvent && task) {
            startDate = task.start_date
                ? formatDate(task.start_date)
                : date;

            endDate = task.due_date
                ? formatDate(task.due_date)
                : startDate;
        } else if (isProjectEvent && event.project) {
            startDate = event.project.start_date
                ? formatDate(event.project.start_date)
                : date;

            endDate = event.project.end_date
                ? formatDate(event.project.end_date)
                : startDate;
        }

        return {
            id: event.event_id,
            title: event.title,
            date,
            startDate,
            endDate,

            time: event.all_day
                ? ""
                : formatTime(event.start_at),

            type: event.event_type,

            project: projectName,
            projectId,
            project_id: projectId,
            projectName,
            projectTitle: projectName,

            task: task?.title ?? undefined,
            taskId: taskId ?? undefined,
            task_id: taskId ?? undefined,

            // The client uses this source to distinguish a task event from
            // a project deadline. Do not use event_type for this field.
            source: isTaskEvent ? "task" : event.event_type,
            sourceId: isTaskEvent
                ? taskId ?? undefined
                : event.event_id,
            source_id: isTaskEvent
                ? taskId ?? undefined
                : event.event_id,

            // Explicit classification prevents missing joins from being
            // incorrectly interpreted as personal tasks.
            taskScope,
            task_scope: taskScope,

            taskStatus: task?.status ?? undefined,
            task_status: task?.status ?? undefined,
            taskPriority: task?.priority ?? undefined,
            task_priority: task?.priority ?? undefined,

            location: event.location ?? undefined,
            description: event.description ?? undefined,

            event_id: event.event_id,
            created_by: event.created_by,
            start_at: event.start_at,
            end_at: event.end_at ?? event.start_at,
            all_day: event.all_day,

            // Preserve cancellation status and metadata.
            status: event.status,
            cancelled_at: event.cancelled_at,
            cancelled_by: event.cancelled_by,
            cancellation_reason: event.cancellation_reason,

            participant_ids: event.participant_ids ?? [],
            client_ids: event.client_ids ?? [],
            supplier_ids: event.supplier_ids ?? [],
        };
    });

    const normalizedRangeEvents = rangeEvents.map((event) => {
        const startDate = formatDate(event.startDate);
        const endDate = formatDate(event.endDate);

        return {
            ...event,
            date: startDate,
            startDate,
            endDate,
        };
    });

    return (
        <CalendarPageInit
            events={events}
            rangeEvents={normalizedRangeEvents}
            participants={contacts.participants}
            clients={contacts.clients}
            suppliers={contacts.suppliers}
            userInfo={userInfo}
        />
    );
}
