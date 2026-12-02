
"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Loader2,
  Save,
  X,
  Search,
  Check,
} from "lucide-react";

import type { Database } from "@/app/lib/supabase/models";
import {
  saveTask,
  type SaveTaskInput,
} from "@/services/project_phases";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];

export type DeliverableTask = Pick<
  TaskRow,
  | "task_id"
  | "title"
  | "description"
  | "stage_id"
  | "start_date"
  | "due_date"
> & {
  memberIds?: string[];
};

export type StageOption = {
  stage_id: string;
  name: string;
};

export type TaskEmployee = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  | "profile_id"
  | "first_name"
  | "last_name"
  | "profile_picture"
  | "job_title"
  | "department"
>;

type Props = {
  projectId: string;
  phaseId: string;
  stages: StageOption[];
  employees: TaskEmployee[];
  task?: DeliverableTask | null;
  onClose: () => void;
  onSaved?: () => void;
};

type TaskFormState = {
  title: string;
  description: string;
  stageId: string;
  startDate: string;
  dueDate: string;
  memberIds: string[];
};

type SaveTaskResult = {
  success?: boolean;
  error?: string;
};

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-70";

const LABEL_CLASS =
  "mb-2 block text-sm font-medium text-gray-700";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getDateInputValue(
  value: string | null | undefined,
): string {
  return value ? value.slice(0, 10) : "";
}

function getInitialFormState(
  task?: DeliverableTask | null,
): TaskFormState {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    stageId: task?.stage_id ?? "",
    startDate: getDateInputValue(task?.start_date),
    dueDate: getDateInputValue(task?.due_date),
    memberIds: task?.memberIds ?? [],
  };
}

function getEmployeeName(employee: TaskEmployee) {
  return `${employee.first_name} ${employee.last_name}`.trim();
}

function getEmployeeInitials(employee: TaskEmployee) {
  return `${employee.first_name.charAt(0)}${employee.last_name.charAt(0)}`;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Não foi possível guardar a tarefa. Tente novamente.";
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function DeliverableModal({
  projectId,
  phaseId,
  stages,
  employees,
  task = null,
  onClose,
  onSaved,
}: Props) {
  const editing = Boolean(task);

  const [form, setForm] = useState<TaskFormState>(() =>
    getInitialFormState(task),
  );

  const [search, setSearch] = useState("");
  const [employeeSearchFocused, setEmployeeSearchFocused] =
    useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /* ------------------------------------------------------------------------ */
  /* Employee selection                                                      */
  /* ------------------------------------------------------------------------ */

  const selectedEmployees = useMemo(
    () =>
      employees.filter((employee) =>
        form.memberIds.includes(employee.profile_id),
      ),
    [employees, form.memberIds],
  );

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return [];

    return employees.filter((employee) => {
      const alreadySelected = form.memberIds.includes(
        employee.profile_id,
      );

      if (alreadySelected) return false;

      const name = getEmployeeName(employee).toLowerCase();
      const department = (employee.department ?? "").toLowerCase();
      const jobTitle = (employee.job_title ?? "").toLowerCase();

      return (
        name.includes(query) ||
        department.includes(query) ||
        jobTitle.includes(query)
      );
    });
  }, [employees, form.memberIds, search]);

  const showEmployeeSuggestions =
    employeeSearchFocused && search.trim().length > 0;

  /* ------------------------------------------------------------------------ */
  /* Form helpers                                                             */
  /* ------------------------------------------------------------------------ */

  function updateField<K extends keyof TaskFormState>(
    field: K,
    value: TaskFormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  }

  function addEmployee(profileId: string) {
    setForm((current) => {
      if (current.memberIds.includes(profileId)) {
        return current;
      }

      return {
        ...current,
        memberIds: [...current.memberIds, profileId],
      };
    });

    setSearch("");
    setError("");
  }

  function removeEmployee(profileId: string) {
    setForm((current) => ({
      ...current,
      memberIds: current.memberIds.filter(
        (id) => id !== profileId,
      ),
    }));

    setError("");
  }

  function handleEmployeeSearchKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Enter" && filteredEmployees.length > 0) {
      event.preventDefault();
      addEmployee(filteredEmployees[0].profile_id);
    }

    if (event.key === "Escape") {
      setSearch("");
      setEmployeeSearchFocused(false);
    }

    if (
      event.key === "Backspace" &&
      !search &&
      selectedEmployees.length > 0
    ) {
      removeEmployee(
        selectedEmployees[selectedEmployees.length - 1].profile_id,
      );
    }
  }

  function handleClose() {
    if (!saving) onClose();
  }

  /* ------------------------------------------------------------------------ */
  /* Submit                                                                   */
  /* ------------------------------------------------------------------------ */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (!projectId || !phaseId) {
      setError(
        "Não foi possível identificar o projecto ou a fase.",
      );
      return;
    }

    const title = form.title.trim();
    const description = form.description.trim();

    if (!title) {
      setError("O título é obrigatório.");
      return;
    }

    if (title.length > 200) {
      setError("O título não pode exceder 200 caracteres.");
      return;
    }

    if (description.length > 5000) {
      setError(
        "A descrição não pode exceder 5000 caracteres.",
      );
      return;
    }

    if (form.memberIds.length === 0) {
      setError(
        "Seleccione pelo menos um colaborador responsável.",
      );
      return;
    }

    if (
      form.startDate &&
      form.dueDate &&
      form.startDate > form.dueDate
    ) {
      setError(
        "A data de início não pode ser posterior à data de entrega.",
      );
      return;
    }

    if (
      form.stageId &&
      !stages.some(
        (stage) => stage.stage_id === form.stageId,
      )
    ) {
      setError(
        "A etapa seleccionada não pertence à fase actual.",
      );
      return;
    }

    const payload: SaveTaskInput = {
      id: task?.task_id,
      projectId,
      phaseId,
      stageId: form.stageId || null,
      title,
      description: description || null,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
      memberIds: [...new Set(form.memberIds)],
    };

    setSaving(true);

    try {
      const result = (await saveTask(
        payload,
      )) as SaveTaskResult | undefined;

      if (result?.success === false) {
        setError(
          result.error ||
            "Não foi possível guardar a tarefa.",
        );
        return;
      }

      onSaved?.();
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="deliverable-modal-title"
        aria-describedby="deliverable-modal-description"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-200 px-6 py-5">
          <div>
            <h2
              id="deliverable-modal-title"
              className="text-lg font-semibold text-gray-900"
            >
              {editing ? "Editar tarefa" : "Nova tarefa"}
            </h2>

            <p
              id="deliverable-modal-description"
              className="mt-1 text-sm text-gray-500"
            >
              {editing
                ? "Actualize os dados e os colaboradores responsáveis por esta tarefa."
                : "Defina o trabalho e os colaboradores responsáveis pela sua execução."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            aria-label="Fechar janela"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Workflow information */}
            {editing && (
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm font-medium text-blue-900">
                  Estado e aprovação geridos pelo fluxo de revisão
                </p>

                <p className="mt-1 text-xs leading-relaxed text-blue-800">
                  Os colaboradores executam e submetem o trabalho
                  para revisão. A tarefa só é concluída após aprovação.
                </p>
              </div>
            )}

            {/* Title */}
            <div>
              <label
                htmlFor="deliverable-title"
                className={LABEL_CLASS}
              >
                Título <span className="text-red-500">*</span>
              </label>

              <input
                id="deliverable-title"
                name="title"
                type="text"
                value={form.title}
                onChange={(event) =>
                  updateField("title", event.target.value)
                }
                placeholder="Ex.: Desenvolver plantas de arquitectura"
                required
                maxLength={200}
                disabled={saving}
                className={INPUT_CLASS}
              />
            </div>

            {/* Employees */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="employee-search"
                  className={LABEL_CLASS.replace("mb-2 ", "")}
                >
                  Colaboradores responsáveis
                  <span className="text-red-500"> *</span>
                </label>

                <span className="text-xs font-medium text-gray-500">
                  {form.memberIds.length} seleccionados
                </span>
              </div>

              <div className="relative">
                {/* Search input with selected employees */}
                <div
                  className={`flex min-h-[46px] flex-wrap items-center gap-2 rounded-lg border bg-white px-3 py-2 transition ${
                    employeeSearchFocused
                      ? "border-[#BD9655] ring-2 ring-[#BD9655]/20"
                      : "border-gray-300"
                  } ${saving ? "cursor-not-allowed bg-gray-100 opacity-70" : ""}`}
                >
                  <Search
                    size={17}
                    className="shrink-0 text-gray-400"
                    aria-hidden="true"
                  />

                  {selectedEmployees.map((employee) => (
                    <span
                      key={employee.profile_id}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#BD9655]/30 bg-[#BD9655]/10 py-1 pl-1.5 pr-1 text-xs font-medium text-gray-800"
                    >
                      {employee.profile_picture ? (
                        <img
                          src={employee.profile_picture}
                          alt=""
                          className="h-5 w-5 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#002950] text-[9px] font-semibold text-white">
                          {getEmployeeInitials(employee)}
                        </span>
                      )}

                      <span className="max-w-[150px] truncate">
                        {getEmployeeName(employee)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          removeEmployee(employee.profile_id)
                        }
                        disabled={saving}
                        aria-label={`Remover ${getEmployeeName(employee)}`}
                        className="rounded p-0.5 text-gray-500 transition hover:bg-white hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] disabled:cursor-not-allowed"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </span>
                  ))}

                  <input
                    id="employee-search"
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={showEmployeeSuggestions}
                    aria-controls="employee-suggestions"
                    autoComplete="off"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    onFocus={() =>
                      setEmployeeSearchFocused(true)
                    }
                    onBlur={() =>
                      setEmployeeSearchFocused(false)
                    }
                    onKeyDown={handleEmployeeSearchKeyDown}
                    placeholder={
                      selectedEmployees.length > 0
                        ? "Adicionar colaborador..."
                        : "Pesquisar colaborador..."
                    }
                    disabled={saving}
                    className="min-w-[150px] flex-1 border-0 bg-transparent py-1 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Suggestions dropdown */}
                {showEmployeeSuggestions && (
                  <div
                    id="employee-suggestions"
                    role="listbox"
                    aria-label="Colaboradores disponíveis"
                    className="absolute left-0 right-0 top-full z-20 mt-2 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
                  >
                    {filteredEmployees.length > 0 ? (
                      filteredEmployees.map((employee) => (
                        <button
                          key={employee.profile_id}
                          type="button"
                          role="option"
                          aria-selected={false}
                          onMouseDown={(event) =>
                            event.preventDefault()
                          }
                          onClick={() =>
                            addEmployee(employee.profile_id)
                          }
                          disabled={saving}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none"
                        >
                          {employee.profile_picture ? (
                            <img
                              src={employee.profile_picture}
                              alt=""
                              className="h-9 w-9 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
                              {getEmployeeInitials(employee)}
                            </span>
                          )}

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-gray-900">
                              {getEmployeeName(employee)}
                            </span>

                            <span className="block truncate text-xs text-gray-500">
                              {[
                                employee.job_title,
                                employee.department,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "Colaborador"}
                            </span>
                          </span>

                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-400">
                            <Check
                              size={16}
                              aria-hidden="true"
                            />
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-4 text-center text-sm text-gray-500">
                        {employees.length === 0
                          ? "Não existem colaboradores disponíveis."
                          : "Nenhum colaborador encontrado."}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <p className="mt-1.5 text-xs text-gray-500">
                Pesquise pelo nome, cargo ou departamento. Pode
                adicionar vários colaboradores à mesma tarefa.
              </p>
            </div>

            {/* Stage */}
            <div>
              <label
                htmlFor="deliverable-stage"
                className={LABEL_CLASS}
              >
                Etapa associada
              </label>

              <select
                id="deliverable-stage"
                name="stage_id"
                value={form.stageId}
                onChange={(event) =>
                  updateField("stageId", event.target.value)
                }
                disabled={saving || stages.length === 0}
                className={`${INPUT_CLASS} bg-white`}
              >
                <option value="">Sem etapa associada</option>

                {stages.map((stage) => (
                  <option
                    key={stage.stage_id}
                    value={stage.stage_id}
                  >
                    {stage.name}
                  </option>
                ))}
              </select>

              <p className="mt-1.5 text-xs text-gray-500">
                {stages.length > 0
                  ? "Seleccione a etapa desta fase a que a tarefa pertence."
                  : "Não existem etapas disponíveis nesta fase."}
              </p>
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="deliverable-description"
                className={LABEL_CLASS}
              >
                Descrição
              </label>

              <textarea
                id="deliverable-description"
                name="description"
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Descreva o trabalho a realizar e os resultados esperados..."
                rows={4}
                maxLength={5000}
                disabled={saving}
                className={`${INPUT_CLASS} resize-y`}
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="deliverable-start-date"
                  className={LABEL_CLASS}
                >
                  Data de início
                </label>

                <input
                  id="deliverable-start-date"
                  name="start_date"
                  type="date"
                  value={form.startDate}
                  max={form.dueDate || undefined}
                  onChange={(event) =>
                    updateField("startDate", event.target.value)
                  }
                  disabled={saving}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="deliverable-due-date"
                  className={LABEL_CLASS}
                >
                  Data de entrega
                </label>

                <input
                  id="deliverable-due-date"
                  name="due_date"
                  type="date"
                  value={form.dueDate}
                  min={form.startDate || undefined}
                  onChange={(event) =>
                    updateField("dueDate", event.target.value)
                  }
                  disabled={saving}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-white px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving || employees.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#002950] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#003968] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  A guardar...
                </>
              ) : (
                <>
                  <Save size={16} aria-hidden="true" />
                  {editing ? "Guardar alterações" : "Criar tarefa"}
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
