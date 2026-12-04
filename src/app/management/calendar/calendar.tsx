
"use client";

import { CalendarDays, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import ViewEventModal, {
  type CalendarEventDetails,
} from "./components/view_event_modal";

import CalendarFilters, {
  type CalendarStatusFilter,
} from "./components/calendar_filters";

import MonthView from "./components/month_view";
import CalendarStats from "./components/calendar_stats";
import CalendarToolbar from "./components/calendar_toolbar";
import SelectedDayAgenda from "./components/selected_day_agenda";
import UpcomingEvents from "./components/upcoming_events";
import WeeklySummary from "./components/weekly_summary";

import { useCalendar } from "./hooks/use_calendar";

import type { CalendarEvent } from "./types";

import CreateMeetingModal from "@/app/management/calendar/components/create_meeting_modal";
import EditMeetingModal, {
  type EditableCalendarEvent,
} from "./components/edit_event_modal";

import type { SelectedAttendee } from "./components/calendar_event_form";
import CalendarWeekView from "./components/week_view";
import CalendarDayView from "./components/day_view";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type CalendarEventWithCreator = CalendarEvent & {
  created_by?: string | null;
  event_id?: string;
  participant_ids?: string[];
  projectId?: string | null;
  project_id?: string | null;
  projectName?: string | null;
  projectTitle?: string | null;
  taskId?: string | null;
  task_id?: string | null;
  taskScope?: "project" | "personal" | null;
  task_scope?: "project" | "personal" | null;
  taskStatus?: string | null;
  task_status?: string | null;
  taskPriority?: string | null;
  task_priority?: string | null;
  taskAssigneeName?: string | null;
  task_assignee_name?: string | null;
  submissionId?: string | null;
  submission_id?: string | null;
  sourceId?: string | null;
  source_id?: string | null;
};

type CalendarPageInitProps = Parameters<typeof useCalendar>[0] &
  Pick<
    Parameters<typeof CreateMeetingModal>[0],
    "participants" | "clients" | "suppliers"
  > & {
    rangeEvents?: CalendarEvent[];

    userInfo?: {
      user?: { id?: string | null } | null;
      userRole?: string | number | null;
    } | null;
    /** Optional server action supplied by the calendar page for event deletion. */
    onDeleteEvent?: (event: CalendarEventDetails) => Promise<void> | void;
  };

/* -------------------------------------------------------------------------- */
/* Event helpers                                                              */
/* -------------------------------------------------------------------------- */

function getSource(event: CalendarEvent): string {
  return String(event.source || event.type);
}

type RelatedEventNavigation = {
  relatedRoute: string | null;
  relatedActionLabel: string | null;
  relatedContextLabel: string | null;
  relatedRecordId: string | null;
  relatedRecordName: string | null;
  taskScope: "project" | "personal" | "unknown" | null;
  taskStatus: string | null;
  taskPriority: string | null;
  taskAssigneeName: string | null;
};

function firstNonEmpty(...values: Array<string | null | undefined>) {
  return (
    values.find((value) => typeof value === "string" && value.trim())?.trim() ??
    null
  );
}

/**
 * Resolve task ownership from the actual task/project relationship.
 * An absent project field is not treated as proof of a personal task: it may
 * mean the calendar query did not include the relationship.
 */
function getRelatedEventNavigation(
  event: CalendarEvent,
): RelatedEventNavigation {
  const source = getSource(event);
  const related = event as CalendarEventWithCreator;
  const projectId = firstNonEmpty(related.projectId, related.project_id);
  const taskId = firstNonEmpty(related.taskId, related.task_id, related.sourceId, related.source_id);
  const hasProjectRelation =
    Object.prototype.hasOwnProperty.call(related, "projectId") ||
    Object.prototype.hasOwnProperty.call(related, "project_id");
  const explicitScope = related.taskScope ?? related.task_scope ?? null;
  const taskScope: "project" | "personal" | "unknown" =
    source === "project_task"
      ? "project"
      : source === "personal_task"
        ? "personal"
        : projectId
          ? "project"
          : hasProjectRelation &&
              (related.projectId === null || related.project_id === null)
            ? "personal"
            : explicitScope ?? "unknown";

  const taskStatus = firstNonEmpty(
    related.taskStatus,
    related.task_status,
  );
  const taskPriority = firstNonEmpty(
    related.taskPriority,
    related.task_priority,
  );
  const taskAssigneeName = firstNonEmpty(
    related.taskAssigneeName,
    related.task_assignee_name,
  );
  const projectName = firstNonEmpty(related.projectName, related.projectTitle);

  if (source === "task" || source === "project_task" || source === "personal_task") {
    const route =
      taskId && taskScope === "project" && projectId
        ? `/management/projects/${encodeURIComponent(projectId)}/tasks?taskId=${encodeURIComponent(taskId)}`
        : taskId && taskScope === "personal"
          ? `/management/my-tasks?taskId=${encodeURIComponent(taskId)}`
          : null;

    return {
      relatedRoute: route,
      relatedActionLabel: taskScope === "project"
        ? "Abrir tarefa do projecto"
        : taskScope === "personal"
          ? "Abrir tarefa pessoal"
          : null,
      relatedContextLabel: taskScope === "project"
        ? "Tarefa de projecto"
        : taskScope === "personal"
          ? "Tarefa pessoal"
          : "Tarefa — contexto por confirmar",
      relatedRecordId: taskId,
      relatedRecordName: projectName,
      taskScope,
      taskStatus,
      taskPriority,
      taskAssigneeName,
    };
  }

  if (source === "project") {
    const id = projectId || firstNonEmpty(related.sourceId, related.source_id) || event.id;
    return {
      relatedRoute: id ? `/management/projects/${encodeURIComponent(id)}` : null,
      relatedActionLabel: "Abrir projecto",
      relatedContextLabel: "Projecto",
      relatedRecordId: id,
      relatedRecordName: projectName,
      taskScope: null,
      taskStatus: null,
      taskPriority: null,
      taskAssigneeName: null,
    };
  }

  if (source === "submission") {
    const id =
      firstNonEmpty(
        related.submissionId,
        related.submission_id,
        related.sourceId,
        related.source_id,
      ) || event.id;
    return {
      relatedRoute: id ? `/management/submissions/${encodeURIComponent(id)}` : null,
      relatedActionLabel: "Ver submissão",
      relatedContextLabel: "Submissão",
      relatedRecordId: id,
      relatedRecordName: null,
      taskScope: null,
      taskStatus: null,
      taskPriority: null,
      taskAssigneeName: null,
    };
  }

  return {
    relatedRoute: null,
    relatedActionLabel: null,
    relatedContextLabel: null,
    relatedRecordId: null,
    relatedRecordName: null,
    taskScope: null,
    taskStatus: null,
    taskPriority: null,
    taskAssigneeName: null,
  };
}

/**
 * Converts an actual calendar event into the structure expected
 * by ViewEventModal.
 */
function toEventDetails(
  event: CalendarEvent,
): CalendarEventDetails {
  const source = event as CalendarEventWithCreator;

  const startDate = event.startDate || event.date;
  const endDate = event.endDate || startDate;

  const startAt =
    event.start_at ||
    `${startDate}T${event.time || "00:00"}:00+01:00`;

  const endAt =
    event.end_at ||
    `${endDate}T${event.time || "00:00"}:00+01:00`;

  const relatedNavigation = getRelatedEventNavigation(event);

  return {
    event_id: source.event_id ?? event.id,
    created_by: source.created_by ?? null,
    ...relatedNavigation,
    title: event.title,
    event_type: event.type,
    start_at: startAt,
    end_at: endAt,
    location: event.location ?? null,
    description: event.description ?? null,
    all_day: event.all_day ?? !event.time,
    participant_ids: source.participant_ids ?? [],
    status: event.status ?? "scheduled",
    cancelled_at: event.cancelled_at ?? null,
    cancelled_by: event.cancelled_by ?? null,
    cancellation_reason: event.cancellation_reason ?? null,
  };
}

/** Maps the details shown in the view modal to what the edit modal expects. */
function toEditableEvent(
  event: CalendarEventDetails,
): EditableCalendarEvent {
  return {
    id: event.event_id,
    title: event.title,
    event_type: event.event_type,
    start_at: event.start_at,
    end_at: event.end_at,
    location: event.location,
    description: event.description,
  };
}

/**
 * Applies the selected status filter without changing the event records.
 * Events without a status are treated as scheduled for backwards compatibility.
 */
function matchesStatusFilter(
  event: CalendarEvent,
  statusFilter: CalendarStatusFilter,
): boolean {
  if (statusFilter === "all") return true;

  const status = event.status ?? "scheduled";

  return status === statusFilter;
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function CalendarPageInit({
  events,
  rangeEvents = [],
  participants,
  clients,
  suppliers,
  userInfo,
  onDeleteEvent,
}: CalendarPageInitProps) {
  const router = useRouter();
  const calendar = useCalendar({
    events,
    rangeEvents,
  });

  const [isCreateEventOpen, setIsCreateEventOpen] =
    useState(false);

  const [selectedEvent, setSelectedEvent] =
    useState<CalendarEventDetails | null>(null);

  const [isViewEventOpen, setIsViewEventOpen] =
    useState(false);

  const [isEditEventOpen, setIsEditEventOpen] =
    useState(false);

  const [activeStatusFilter, setActiveStatusFilter] =
    useState<CalendarStatusFilter>("all");

  /* ---------------------------------------------------------------------- */
  /* Status-filtered calendar data                                          */
  /* ---------------------------------------------------------------------- */

  /**
   * useCalendar already applies the event-type and search filters.
   * We apply the status filter to its date map so that all calendar
   * views receive the same filtered events.
   *
   * Cancelled events remain in the map when the status filter is "all".
   */
  const filteredEventsByDate = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();

    for (const [date, dayEvents] of calendar.eventsByDate) {
      const filteredDayEvents = dayEvents.filter((event) =>
        matchesStatusFilter(event, activeStatusFilter),
      );

      if (filteredDayEvents.length > 0) {
        result.set(date, filteredDayEvents);
      }
    }

    return result;
  }, [calendar.eventsByDate, activeStatusFilter]);

  const filteredSelectedEvents = useMemo(
    () =>
      calendar.selectedEvents.filter((event) =>
        matchesStatusFilter(event, activeStatusFilter),
      ),
    [calendar.selectedEvents, activeStatusFilter],
  );

  const filteredUpcomingEvents = useMemo(
    () =>
      calendar.upcomingEvents.filter((event) =>
        matchesStatusFilter(event, activeStatusFilter),
      ),
    [calendar.upcomingEvents, activeStatusFilter],
  );

  const filteredThisWeekEvents = useMemo(
    () =>
      calendar.thisWeekEvents.filter((event) =>
        matchesStatusFilter(event, activeStatusFilter),
      ),
    [calendar.thisWeekEvents, activeStatusFilter],
  );

  /* ---------------------------------------------------------------------- */
  /* Derived data for the edit modal                                        */
  /* ---------------------------------------------------------------------- */

  const editableEvent = useMemo(
    () => (selectedEvent ? toEditableEvent(selectedEvent) : null),
    [selectedEvent],
  );

  const initialAttendees = useMemo<SelectedAttendee[]>(() => {
    const ids = new Set(selectedEvent?.participant_ids ?? []);

    return participants
      .filter((person: { profile_id: string }) =>
        ids.has(person.profile_id),
      )
      .map((person: {
        profile_id: string;
        first_name: string | null;
        last_name: string | null;
        email: string | null;
      }) => ({
        key: `profile:${person.profile_id}`,
        id: person.profile_id,
        name:
          [person.first_name, person.last_name]
            .filter(Boolean)
            .join(" ")
            .trim() ||
          person.email ||
          "Utilizador",
        email: person.email,
        category: "team" as const,
      }));
  }, [selectedEvent, participants]);

  /* ---------------------------------------------------------------------- */
  /* Modal handlers                                                         */
  /* ---------------------------------------------------------------------- */

  function openEventModal() {
    setIsCreateEventOpen(true);
  }

  function closeEventModal() {
    setIsCreateEventOpen(false);
  }

  function closeViewEventModal() {
    setIsViewEventOpen(false);
    setSelectedEvent(null);
  }

  function closeEditEventModal() {
    setIsEditEventOpen(false);
    setSelectedEvent(null);
  }

  /**
   * Always show the event details first. Related records are opened through
   * the contextual action inside the modal, using the task/project relation.
   */
  function handleSelectEvent(event: CalendarEvent) {
    setSelectedEvent(toEventDetails(event));
    setIsEditEventOpen(false);
    setIsViewEventOpen(true);
  }

  function handleEditEvent(event: CalendarEventDetails) {
    setSelectedEvent(event);
    setIsViewEventOpen(false);
    setIsEditEventOpen(true);
  }

  const handleSelectDate = (date: string) => {
    calendar.setSelectedDate(date);
  };

  /* ---------------------------------------------------------------------- */
  /* Current user                                                           */
  /* ---------------------------------------------------------------------- */

  const currentUserId = userInfo?.user?.id ?? null;

  const currentUserRoleId = (() => {
    const role = userInfo?.userRole;

    if (role == null) return null;

    const normalizedRole = String(role).trim().toLowerCase();

    if (normalizedRole === "1" || normalizedRole === "admin") {
      return "admin";
    }

    return normalizedRole;
  })();

  /* ---------------------------------------------------------------------- */
  /* Render                                                                 */
  /* ---------------------------------------------------------------------- */

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F7F7F5] px-2 py-3 sm:px-4 sm:py-6 md:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-col gap-4 sm:gap-6">
        <header className="flex min-w-0 flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-0">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2 text-xs text-neutral-500 sm:mb-1.5 sm:text-sm">
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span>Planeamento</span>
            </div>

            <h1 className="text-xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
              Calendário
            </h1>

            <p className="mt-1 max-w-2xl text-xs leading-5 text-neutral-500 sm:text-sm">
              Acompanhe projectos, tarefas, reuniões e prazos.
            </p>
          </div>

          <button
            type="button"
            onClick={openEventModal}
            className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#BD9655] px-5 text-sm font-semibold text-[#002950] transition hover:bg-[#a9854b] sm:h-11 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Novo evento</span>
          </button>
        </header>

        <div className="min-w-0">
          <CalendarStats
            monthCount={calendar.monthEvents.filter((event) => matchesStatusFilter(event, activeStatusFilter)).length}
            todayCount={calendar.todayEvents.filter((event) => matchesStatusFilter(event, activeStatusFilter)).length}
            nextSevenDaysCount={calendar.nextSevenDaysEvents.filter((event) => matchesStatusFilter(event, activeStatusFilter)).length}
            upcomingDeadlinesCount={calendar.upcomingDeadlines.filter((event) => matchesStatusFilter(event, activeStatusFilter)).length}
          />
        </div>

        <div className="grid min-w-0 items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200/80 bg-white sm:rounded-2xl">
            <div className="min-w-0 border-b border-neutral-200/80 px-2 py-2.5 sm:px-5 sm:py-4 lg:px-6 lg:py-5">
              <CalendarToolbar
                periodLabel={calendar.periodLabel}
                view={calendar.view}
                search={calendar.search}
                onSearchChange={calendar.setSearch}
                onViewChange={calendar.setView}
                onPreviousPeriod={calendar.previousPeriod}
                onNextPeriod={calendar.nextPeriod}
                onToday={calendar.goToday}
              />
            </div>

            <div className="min-w-0 border-b border-neutral-200/80 px-2 py-2.5 sm:px-5 sm:py-4 lg:px-6">
              <CalendarFilters
                activeFilter={calendar.activeFilter}
                onChange={calendar.setActiveFilter}
                activeStatusFilter={activeStatusFilter}
                onStatusChange={setActiveStatusFilter}
              />
            </div>

            <div className="w-full min-w-0 p-1 sm:p-4 lg:p-6">
              {calendar.view === "month" && (
                <MonthView
                  calendarDays={calendar.calendarDays}
                  currentDate={calendar.currentDate}
                  todayKey={calendar.todayKey}
                  selectedDate={calendar.selectedDate}
                  eventsByDate={filteredEventsByDate}
                  onSelectDate={calendar.setSelectedDate}
                  onSelectEvent={handleSelectEvent}
                />
              )}

              {calendar.view === "week" && (
                <CalendarWeekView
                  dates={calendar.visibleDates}
                  eventsByDate={filteredEventsByDate}
                  selectedDate={calendar.selectedDate}
                  onSelectDate={handleSelectDate}
                  onSelectEvent={handleSelectEvent}
                />
              )}

              {calendar.view === "day" && (
                <CalendarDayView
                  date={
                    calendar.selectedDate
                      ? new Date(`${calendar.selectedDate}T12:00:00`)
                      : calendar.currentDate
                  }
                  eventsByDate={filteredEventsByDate}
                  onSelectEvent={handleSelectEvent}
                />
              )}
            </div>
          </section>

          <aside className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-6 xl:flex xl:flex-col">
            <div className="min-w-0 sm:col-span-2 xl:col-auto">
              <SelectedDayAgenda
                selectedDate={calendar.selectedDate}
                selectedEvents={filteredSelectedEvents}
                onClear={() => calendar.setSelectedDate(null)}
                onAddEvent={openEventModal}
                onSelectEvent={handleSelectEvent}
              />
            </div>

            <div className="min-w-0">
              <UpcomingEvents
                events={filteredUpcomingEvents}
                onSelectDate={calendar.setSelectedDate}
              />
            </div>

            <div className="min-w-0">
              <WeeklySummary
                weekLabel={calendar.weekLabel}
                eventCount={filteredThisWeekEvents.length}
                projectCount={calendar.weekProjectCount}
              />
            </div>
          </aside>
        </div>
      </div>

      <CreateMeetingModal
        open={isCreateEventOpen}
        onClose={closeEventModal}
        participants={participants}
        clients={clients}
        suppliers={suppliers}
      />

      <ViewEventModal
        open={isViewEventOpen}
        event={selectedEvent}
        currentUserId={currentUserId}
        currentUserRoleId={currentUserRoleId}
        onCloseAction={closeViewEventModal}
        onEditAction={handleEditEvent}
        onDeleteAction={
          onDeleteEvent
            ? async (event) => {
                await onDeleteEvent(event);
                router.refresh();
              }
            : undefined
        }
      />

      <EditMeetingModal
        open={isEditEventOpen}
        event={editableEvent}
        onClose={closeEditEventModal}
        participants={participants}
        clients={clients}
        suppliers={suppliers}
        initialAttendees={initialAttendees}
      />
    </main>
  );
}
