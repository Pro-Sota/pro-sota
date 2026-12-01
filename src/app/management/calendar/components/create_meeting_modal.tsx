
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, CalendarDays } from "lucide-react";

import { createCalendarEventAction } from "@/actions/calendar";
import EventForm, {
  buildEventPayload,
  type CalendarClientOption,
  type CalendarParticipant,
  type CalendarSupplierOption,
  type EventFormValues,
} from "./calendar_event_form";

// Re-exported so existing imports keep working.
export type {
  CalendarClientOption,
  CalendarParticipant,
  CalendarSupplierOption,
} from "./calendar_event_form";

type CreateMeetingModalProps = {
  open: boolean;
  onClose: () => void;
  participants: CalendarParticipant[];
  clients: CalendarClientOption[];
  suppliers: CalendarSupplierOption[];
  mode?: "meeting" | "event";
};

export default function CreateMeetingModal({
  open,
  onClose,
  participants,
  clients,
  suppliers,
  mode = "meeting",
}: CreateMeetingModalProps) {
  const router = useRouter();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const submittingRef = useRef(false);
  const onCloseRef = useRef(onClose);

  // Keep the latest values without reinstalling the keyboard listener.
  onCloseRef.current = onClose;
  submittingRef.current = submitting;

  useEffect(() => {
    if (!open) return;

    setError("");

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;

    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();

        if (!submittingRef.current) {
          onCloseRef.current();
        }

        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;

      if (!dialog) return;

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => {
        return element.getAttribute("aria-hidden") !== "true";
      });

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement =
        focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === firstElement ||
          !dialog.contains(document.activeElement)
        ) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        if (
          document.activeElement === lastElement ||
          !dialog.contains(document.activeElement)
        ) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);

      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const handleClose = () => {
    if (!submittingRef.current) {
      onClose();
    }
  };

  const handleSubmit = async (values: EventFormValues) => {
    if (submittingRef.current) return;

    setError("");
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const result = await createCalendarEventAction(
        buildEventPayload(values, mode),
      );

      if (!result.success) {
        setError(
          result.error || "Não foi possível guardar o evento.",
        );
        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError(
        "Não foi possível contactar o servidor. Tente novamente.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const title =
    mode === "event" ? "Novo evento" : "Agendar reunião";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-meeting-title"
        aria-describedby="create-meeting-description"
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xl outline-none"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#002950]/[0.06]">
              <CalendarDays
                aria-hidden="true"
                className="h-5 w-5 text-[#002950]"
              />
            </div>

            <div className="min-w-0">
              <h2
                id="create-meeting-title"
                className="font-semibold tracking-tight text-gray-900"
              >
                {title}
              </h2>

              <p
                id="create-meeting-description"
                className="mt-0.5 text-xs text-gray-500 sm:text-sm"
              >
                Defina os detalhes e convide os participantes.
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Fechar"
            className="ml-3 rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X
              aria-hidden="true"
              className="h-5 w-5"
            />
          </button>
        </header>

        <EventForm
          mode={mode}
          participants={participants}
          clients={clients}
          suppliers={suppliers}
          submitting={submitting}
          error={error}
          submitLabel={
            mode === "event" ? "Criar evento" : "Agendar reunião"
          }
          onSubmit={handleSubmit}
          onCancel={handleClose}
        />
      </section>
    </div>
  );
}
