// Replace the existing create_phase_modal.tsx with this reusable create/edit modal.
"use client";

import { FormEvent, useState } from "react";
import { Loader2, X } from "lucide-react";
import { savePhase } from "@/actions/phase";

import type { Database } from "../../../../../../../models";

type Phase = Database["public"]["Tables"]["project_phases"]["Row"];
type PhaseStatus = "not_started" | "in_progress" | "completed";

interface AddPhaseModalProps {
  projectId: string;
  nextSortOrder: number;
  phase?: Phase | null;
  onClose: () => void;
  onSaved?: () => void;
}

function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

export default function AddPhaseModal({
  projectId,
  nextSortOrder,
  phase = null,
  onClose,
  onSaved,
}: AddPhaseModalProps) {
  const isEditing = Boolean(phase);
  const [name, setName] = useState(phase?.name ?? "");
  const [description, setDescription] = useState(phase?.description ?? "");
  const [status, setStatus] = useState<PhaseStatus>(
    (phase?.status as PhaseStatus | undefined) ?? "not_started",
  );
  const [plannedStart, setPlannedStart] = useState(toDateInput(phase?.planned_start ?? null));
  const [plannedEnd, setPlannedEnd] = useState(toDateInput(phase?.planned_end ?? null));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("O nome da fase é obrigatório.");
      return;
    }
    if (trimmedName.length > 150) {
      setError("O nome da fase não pode exceder 150 caracteres.");
      return;
    }
    if (plannedStart && plannedEnd && plannedEnd < plannedStart) {
      setError("A data prevista de conclusão não pode ser anterior à data de início.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await savePhase(phase?.phase_id ?? null, {
        project_id: projectId,
        name: trimmedName,
        description: description.trim() || null,
        status,
        planned_start: plannedStart || null,
        planned_end: plannedEnd || null,
        actual_start: phase?.actual_start ?? null,
        actual_end: phase?.actual_end ?? null,
        sort_order: phase?.sort_order ?? nextSortOrder,
      });

      onSaved?.();
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : isEditing
            ? "Não foi possível actualizar a fase."
            : "Não foi possível criar a fase.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="phase-modal-title"
        className="my-auto w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
          <div className="min-w-0">
            <h2 id="phase-modal-title" className="text-lg font-semibold text-[#002950]">
              {isEditing ? "Editar fase" : "Adicionar fase"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {isEditing
                ? "Actualize os dados e o planeamento desta fase."
                : "Crie uma nova fase para este projecto."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar"
            className="shrink-0 rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-5 px-6 py-6">
            <div>
              <label htmlFor="phase-name" className="mb-2 block text-sm font-medium text-gray-700">
                Nome da fase
              </label>
              <input
                id="phase-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Estudo Prévio"
                autoFocus
                maxLength={150}
                required
                disabled={isSubmitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20 disabled:bg-gray-50"
              />
            </div>

            <div>
              <label htmlFor="phase-description" className="mb-2 block text-sm font-medium text-gray-700">
                Descrição <span className="ml-1 font-normal text-gray-400">(opcional)</span>
              </label>
              <textarea
                id="phase-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Descreva brevemente esta fase..."
                rows={3}
                disabled={isSubmitting}
                className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20 disabled:bg-gray-50"
              />
            </div>

            <div>
              <label htmlFor="phase-status" className="mb-2 block text-sm font-medium text-gray-700">
                Estado
              </label>
              <select
                id="phase-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as PhaseStatus)}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20 disabled:bg-gray-50"
              >
                <option value="not_started">Por iniciar</option>
                <option value="in_progress">Em curso</option>
                <option value="completed">Concluída</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="planned-start" className="mb-2 block text-sm font-medium text-gray-700">
                  Data de início prevista
                </label>
                <input
                  id="planned-start"
                  type="date"
                  value={plannedStart}
                  onChange={(event) => setPlannedStart(event.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20 disabled:bg-gray-50"
                />
              </div>
              <div>
                <label htmlFor="planned-end" className="mb-2 block text-sm font-medium text-gray-700">
                  Data de conclusão prevista
                </label>
                <input
                  id="planned-end"
                  type="date"
                  value={plannedEnd}
                  min={plannedStart || undefined}
                  onChange={(event) => setPlannedEnd(event.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20 disabled:bg-gray-50"
                />
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#BD9655] px-4 py-2.5 text-sm font-medium text-[#002950] transition-colors hover:bg-[#BD9655]/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isSubmitting
                ? isEditing ? "A guardar..." : "A adicionar..."
                : isEditing ? "Guardar alterações" : "Adicionar fase"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
