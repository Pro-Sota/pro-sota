
"use client";

import {
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  FileText,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Ban,
  ArrowUpRight,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import type { EventType } from "../types";
import { useToast } from "@/app/components/toast/use_toast";
import { cancelCalendarMeetingAction } from "@/actions/calendar";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type CalendarEventParticipant = {
  profile_id?: string | null;
  client_id?: string | null;
  supplier_id?: string | null;

  first_name?: string | null;
  last_name?: string | null;
  name?: string | null;
  email?: string | null;
  organization_name?: string | null;
  supplier_name?: string | null;

  category?: "team" | "clients" | "suppliers";
};

export type CalendarEventDetails = {
  event_id: string;
  created_by?: string | null;
  title: string;
  event_type: EventType;
  start_at: string;
  end_at: string;
  location: string | null;
  description: string | null;
  status: "scheduled" | "cancelled" | null;
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  cancellation_reason?: string | null;
  all_day: boolean;
  participants?: CalendarEventParticipant[];
  participant_ids?: string[];
  relatedRoute?: string | null;
  relatedActionLabel?: string | null;
  relatedContextLabel?: string | null;
  relatedRecordId?: string | null;
  relatedRecordName?: string | null;
  taskScope?: "project" | "personal" | "unknown" | null;
  taskStatus?: string | null;
  taskPriority?: string | null;
  taskAssigneeName?: string | null;
};

type ViewEventModalProps = {
  open: boolean;
  event: CalendarEventDetails | null;
  currentUserId?: string | null;
  currentUserRoleId?: string | null;
  onCloseAction: () => void;
  onEditAction?: (event: CalendarEventDetails) => void;
  onDeleteAction?: (event: CalendarEventDetails) => Promise<void> | void;
};

type ParticipantCategory = "team" | "clients" | "suppliers";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const ADMIN_ROLE_IDS = new Set([
  "1",
  "admin",
  "superadmin",
]);

const EVENT_LABELS: Record<string, string> = {
  meeting: "Reunião",
  site_visit: "Visita à obra",
  deadline: "Prazo",
  task: "Tarefa",
  submission: "Entrega",
  project: "Projecto",
};

const PARTICIPANT_CATEGORY_LABELS: Record<ParticipantCategory, string> = {
  team: "Equipa",
  clients: "Cliente",
  suppliers: "Fornecedor",
};

/* -------------------------------------------------------------------------- */
/* Formatting                                                                 */
/* -------------------------------------------------------------------------- */

function isDateOnly(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function formatDate(value: string): string {
  if (!value) return "Data não disponível";

  let date: Date;

  if (isDateOnly(value)) {
    const [year, month, day] = value.split("-").map(Number);
    date = new Date(year, month - 1, day);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {
    return "Data não disponível";
  }

  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: isDateOnly(value) ? undefined : "Africa/Luanda",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string): string {
  if (!value) return "--:--";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }

  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Africa/Luanda",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/* Participants                                                               */
/* -------------------------------------------------------------------------- */

function getParticipantName(
  participant: CalendarEventParticipant,
): string {
  if (participant.name?.trim()) {
    return participant.name.trim();
  }

  if (participant.supplier_name?.trim()) {
    return participant.supplier_name.trim();
  }

  const fullName = [
    participant.first_name,
    participant.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    fullName ||
    participant.organization_name ||
    participant.email ||
    "Utilizador"
  );
}

function getParticipantCategory(
  participant: CalendarEventParticipant,
): ParticipantCategory {
  if (participant.category) {
    return participant.category;
  }

  if (participant.client_id) {
    return "clients";
  }

  if (participant.supplier_id) {
    return "suppliers";
  }

  return "team";
}

function getParticipantKey(
  participant: CalendarEventParticipant,
  index: number,
): string {
  return (
    participant.profile_id ||
    participant.client_id ||
    participant.supplier_id ||
    participant.email ||
    `${getParticipantName(participant)}-${index}`
  );
}

function getParticipantInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function ViewEventModal({
  open,
  event,
  currentUserId,
  currentUserRoleId,
  onCloseAction,
  onEditAction,
  onDeleteAction,
}: ViewEventModalProps) {
  const router = useRouter();
  const toast = useToast();

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [showCancelConfirmation, setShowCancelConfirmation] =
    useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const cancellationReasonRef = useRef<HTMLTextAreaElement>(null);

  const isBusy = isDeleting || isCancelling;

  /* ------------------------------------------------------------------------ */
  /* Focus management                                                         */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!open) return;

    closeButtonRef.current?.focus();
  }, [open, event?.event_id]);

  useEffect(() => {
    if (!open || !showCancelConfirmation) return;

    cancellationReasonRef.current?.focus();
  }, [open, showCancelConfirmation]);

  /* ------------------------------------------------------------------------ */
  /* Keyboard handling                                                        */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(keyboardEvent: KeyboardEvent) {
      if (keyboardEvent.key === "Escape") {
        if (isBusy) return;

        if (showCancelConfirmation) {
          closeCancelConfirmation();
          return;
        }

        onCloseAction();
        return;
      }

      if (keyboardEvent.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(
        (element) => element.getAttribute("aria-hidden") !== "true",
      );

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (
        keyboardEvent.shiftKey &&
        document.activeElement === first
      ) {
        keyboardEvent.preventDefault();
        last.focus();
      } else if (
        !keyboardEvent.shiftKey &&
        document.activeElement === last
      ) {
        keyboardEvent.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    open,
    isBusy,
    showCancelConfirmation,
    onCloseAction,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Reset state                                                              */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!open) {
      setIsDeleting(false);
      setDeleteError(null);
      setShowCancelConfirmation(false);
      setCancellationReason("");
      setIsCancelling(false);
      setCancelError(null);
    }
  }, [open, event?.event_id]);

  if (!open || !event) {
    return null;
  }

  const selectedEvent = event;
  const participants = selectedEvent.participants ?? [];

  const normalizedRole = String(currentUserRoleId ?? "")
    .trim()
    .toLowerCase();

  const isAdmin = ADMIN_ROLE_IDS.has(normalizedRole);

  const isCreator =
    Boolean(currentUserId) &&
    Boolean(selectedEvent.created_by) &&
    currentUserId === selectedEvent.created_by;

  const canManage = isAdmin || isCreator;

  const isMeeting = selectedEvent.event_type === "meeting";
  const isCancelled = selectedEvent.status === "cancelled";
  const isScheduled = selectedEvent.status === "scheduled";

  const canEdit =
    canManage &&
    !isCancelled &&
    Boolean(onEditAction);

  // Cancelled records are retained for historical purposes.
  const canDelete =
    canManage &&
    !isCancelled &&
    Boolean(onDeleteAction);

  const canCancel =
    canManage &&
    isMeeting &&
    isScheduled;

  /* ------------------------------------------------------------------------ */
  /* Actions                                                                  */
  /* ------------------------------------------------------------------------ */

  async function handleDelete() {
    if (!onDeleteAction || !canDelete || isBusy) return;

    const confirmed = await toast.confirm({
      title: "Eliminar evento",
      message: "Tem a certeza de que pretende eliminar este evento?",
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      variant: "destructive",
    });

    if (!confirmed) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await onDeleteAction(selectedEvent);
      onCloseAction();
    } catch (error) {
      console.error("Erro ao eliminar evento:", error);

      setDeleteError(
        error instanceof Error
          ? error.message
          : "Não foi possível eliminar o evento. Tente novamente.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleCancelMeeting() {
    if (!canCancel || isBusy) return;

    setIsCancelling(true);
    setCancelError(null);

    try {
      const result = await cancelCalendarMeetingAction(
        selectedEvent.event_id,
        cancellationReason.trim(),
      );

      if (!result.success) {
        setCancelError(
          result.error || "Não foi possível cancelar a reunião.",
        );
        return;
      }

      setShowCancelConfirmation(false);
      setCancellationReason("");

      router.refresh();
      onCloseAction();
    } catch (error) {
      console.error("Erro ao cancelar reunião:", error);

      setCancelError(
        error instanceof Error
          ? error.message
          : "Não foi possível cancelar a reunião. Tente novamente.",
      );
    } finally {
      setIsCancelling(false);
    }
  }

  function handleEdit() {
    if (onEditAction && canEdit && !isBusy) {
      onEditAction(selectedEvent);
    }
  }

  function handleOpenRelatedRecord() {
    if (!selectedEvent.relatedRoute || isBusy) return;

    const destination = selectedEvent.relatedRoute;
    onCloseAction();
    router.push(destination);
  }

  function openCancelConfirmation() {
    if (!canCancel || isBusy) return;

    setCancellationReason("");
    setCancelError(null);
    setShowCancelConfirmation(true);
  }

  function closeCancelConfirmation() {
    if (isCancelling) return;

    setShowCancelConfirmation(false);
    setCancellationReason("");
    setCancelError(null);

    requestAnimationFrame(() => {
      cancelButtonRef.current?.focus();
    });
  }

  const cancellationStatusMessage = isMeeting
    ? "Esta reunião foi cancelada"
    : "Este evento foi cancelado";

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(mouseEvent) => {
        if (
          mouseEvent.target === mouseEvent.currentTarget &&
          !isBusy
        ) {
          if (showCancelConfirmation) {
            closeCancelConfirmation();
          } else {
            onCloseAction();
          }
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-event-title"
        aria-describedby="view-event-description"
        tabIndex={-1}
        className="my-auto w-full max-w-lg overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl outline-none"
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-5 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F3EBDD]">
              <CalendarDays className="h-5 w-5 text-[#002950]" />
            </div>

            <div className="min-w-0">
              <h2
                id="view-event-title"
                className="break-words text-lg font-semibold text-gray-900"
              >
                {selectedEvent.title}
              </h2>

              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                  {EVENT_LABELS[selectedEvent.event_type] ??
                    selectedEvent.event_type}
                </span>

                {isCancelled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                    <Ban className="h-3 w-3" />
                    Cancelada
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseAction}
            disabled={isBusy}
            aria-label="Fechar detalhes do evento"
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Event details */}
        <div
          id="view-event-description"
          className="max-h-[65vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-6"
        >
          {/* Cancellation status */}
          {isCancelled && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                <Ban className="h-4 w-4" />
                {cancellationStatusMessage}
              </div>

              {selectedEvent.cancelled_at && (
                <p className="mt-2 text-sm text-red-700">
                  Cancelada em{" "}
                  {formatDate(selectedEvent.cancelled_at)} às{" "}
                  {formatTime(selectedEvent.cancelled_at)}
                </p>
              )}

              {selectedEvent.cancellation_reason && (
                <div className="mt-3 border-t border-red-200 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                    Motivo do cancelamento
                  </p>

                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-red-800">
                    {selectedEvent.cancellation_reason}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Date */}
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-[#BD9655]" />

            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900">Data</p>

              <p className="mt-1 text-sm text-gray-600">
                {formatDate(selectedEvent.start_at)}
              </p>

              {formatDate(selectedEvent.start_at) !==
                formatDate(selectedEvent.end_at) && (
                <p className="mt-1 text-sm text-gray-600">
                  Até {formatDate(selectedEvent.end_at)}
                </p>
              )}
            </div>
          </div>

          {/* Time */}
          <div className="flex items-start gap-3">
            <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#BD9655]" />

            <div>
              <p className="text-sm font-medium text-gray-900">Horário</p>

              <p className="mt-1 text-sm text-gray-600">
                {selectedEvent.all_day
                  ? "Dia inteiro"
                  : `${formatTime(selectedEvent.start_at)} – ${formatTime(selectedEvent.end_at)}`}

                {!selectedEvent.all_day && (
                  <span className="ml-1 text-xs text-gray-400">
                    (Luanda)
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#BD9655]" />

            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900">
                Localização
              </p>

              <p className="mt-1 break-words text-sm text-gray-600">
                {selectedEvent.location || "Sem localização definida"}
              </p>
            </div>
          </div>

          {/* Description */}
          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[#BD9655]" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900">
                Agenda / notas
              </p>

              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                {selectedEvent.description || "Sem descrição."}
              </p>
            </div>
          </div>

          {/* Participants */}
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#BD9655]" />

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-gray-900">
                  Participantes
                </p>

                <span className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600">
                  {participants.length}
                </span>
              </div>

              {participants.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">
                  Nenhum participante associado.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {participants.map((participant, index) => {
                    const name = getParticipantName(participant);
                    const category = getParticipantCategory(participant);

                    return (
                      <li
                        key={getParticipantKey(participant, index)}
                        className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#002950] text-xs font-semibold text-white">
                          {getParticipantInitials(name) || "U"}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900">
                            {name}
                          </p>

                          {participant.email && (
                            <p className="mt-0.5 truncate text-xs text-gray-500">
                              {participant.email}
                            </p>
                          )}

                          {participant.organization_name && (
                            <p className="mt-0.5 truncate text-xs text-gray-500">
                              {participant.organization_name}
                            </p>
                          )}
                        </div>

                        <span
                          className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-medium ${
                            category === "team"
                              ? "bg-[#002950]/[0.07] text-[#002950]"
                              : category === "clients"
                                ? "bg-[#BD9655]/15 text-[#78551F]"
                                : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          {PARTICIPANT_CATEGORY_LABELS[category]}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Cancellation confirmation */}
          {showCancelConfirmation && (
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-100">
                  <Ban className="h-4 w-4 text-red-700" />
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-red-900">
                    Cancelar esta reunião?
                  </h3>

                  <p className="mt-1 text-sm leading-5 text-red-800">
                    A reunião ficará marcada como cancelada. O registo e
                    os participantes serão mantidos.
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="cancellation-reason"
                  className="mb-1.5 block text-sm font-medium text-gray-800"
                >
                  Motivo do cancelamento
                  <span className="ml-1 font-normal text-gray-500">
                    (opcional)
                  </span>
                </label>

                <textarea
                  ref={cancellationReasonRef}
                  id="cancellation-reason"
                  value={cancellationReason}
                  onChange={(changeEvent) =>
                    setCancellationReason(changeEvent.target.value)
                  }
                  maxLength={1000}
                  rows={3}
                  disabled={isCancelling}
                  placeholder="Indique o motivo do cancelamento..."
                  className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#002950] focus:ring-2 focus:ring-[#002950]/10 disabled:opacity-60"
                />

                <p className="mt-1 text-right text-xs text-gray-500">
                  {cancellationReason.length}/1000
                </p>
              </div>

              {cancelError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-700"
                >
                  {cancelError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={closeCancelConfirmation}
                  disabled={isCancelling}
                  className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  onClick={handleCancelMeeting}
                  disabled={isCancelling}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCancelling ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Ban className="h-4 w-4" />
                  )}

                  {isCancelling ? "A cancelar..." : "Confirmar cancelamento"}
                </button>
              </div>
            </div>
          )}

          {/* Errors */}
          {deleteError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {deleteError}
            </p>
          )}
        </div>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-1">
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isBusy || showCancelConfirmation}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDeleting ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}

                {isDeleting ? "A eliminar..." : "Eliminar"}
              </button>
            )}

            {canCancel && !showCancelConfirmation && (
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={openCancelConfirmation}
                disabled={isBusy}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Ban className="h-4 w-4" />
                Cancelar reunião
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCloseAction}
              disabled={isBusy}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Fechar
            </button>

            {selectedEvent.relatedRoute && selectedEvent.relatedActionLabel && (
              <button
                type="button"
                onClick={handleOpenRelatedRecord}
                disabled={isBusy || showCancelConfirmation}
                className="inline-flex items-center gap-2 rounded-lg bg-[#002950] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#003968] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {selectedEvent.relatedActionLabel}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            )}

            {canEdit && (
              <button
                type="button"
                onClick={handleEdit}
                disabled={isBusy || showCancelConfirmation}
                className="inline-flex items-center gap-2 rounded-lg bg-[#002950] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#003968] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Pencil className="h-4 w-4" />
                Editar
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}
