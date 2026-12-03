
"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Check,
  ChevronRight,
  Loader2,
  Save,
} from "lucide-react";

import { createProjectAction } from "@/actions/create_project";

import type { ClientOption } from "@/app/management/clients/types";

import {
  Breadcrumb,
  CancelConfirmDialog,
  SuccessScreen,
} from "./components/form_components";

import {
  ProjectInfoSection,
  LocationSection,
  TimelineSection,
} from "./components/form_section";

import {
  INITIAL_PROJECT,
  BREADCRUMB_ITEMS,
  PROJECT_SPECIALITIES,
} from "./types";

import type {
  ProjectFormState,
  ProjectSpeciality,
} from "./types";

import {
  calculateProgress,
  calculateDuration,
  prepareProjectPayload,
} from "./utils";

const DRAFT_STORAGE_KEY = "pro-sota:new-project:draft";
const DRAFT_VERSION = 2;

type StoredProjectDraft = {
  version?: number;
  form?: Partial<ProjectFormState>;
  savedAt?: string;
};

type SectionKey =
  | "information"
  | "specialities"
  | "client"
  | "location"
  | "timeline";

type NewProjectFormProps = {
  clients: ClientOption[];
};

export default function NewProjectForm({
  clients,
}: NewProjectFormProps) {
  const router = useRouter();

  const [form, setForm] =
    useState<ProjectFormState>(INITIAL_PROJECT);

  const [submitted, setSubmitted] = useState(false);

  const [createdProjectId, setCreatedProjectId] =
    useState<string | null>(null);

  const [createdProjectCode, setCreatedProjectCode] =
    useState<string | null>(null);

  const [showCancelConfirm, setShowCancelConfirm] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [savingDraft, setSavingDraft] = useState(false);

  const [draftLoaded, setDraftLoaded] = useState(false);

  const [hasDraft, setHasDraft] = useState(false);

  const [draftSavedAt, setDraftSavedAt] =
    useState<Date | null>(null);

  const [draftSaveError, setDraftSaveError] =
    useState<string | null>(null);

  const [isAutoSaving, setIsAutoSaving] =
    useState(false);

  const [formError, setFormError] =
    useState<string | null>(null);

  const initialLoadRef = useRef(true);

  const autoSaveTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAutoSaveTimeout = useCallback(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
      autoSaveTimeoutRef.current = null;
    }
  }, []);

  const sectionRefs =
    useRef<Record<string, HTMLDivElement | null>>({});

  const progress = useMemo(
    () => calculateProgress(form),
    [form]
  );

  const durationInfo = useMemo(
    () =>
      calculateDuration(
        form.start_date ?? null,
        form.end_date ?? null
      ),
    [form.start_date, form.end_date]
  );

  const duration = durationInfo.invalid
    ? 0
    : durationInfo.totalDays ?? 0;

  const isComplete = useMemo(() => {
    const title = String(form.title ?? "").trim();
    const projectType = String(form.type ?? "").trim();

    const municipality = String(
      form.municipality ?? ""
    ).trim();

    const address = String(
      form.address_line_1 ?? ""
    ).trim();

    if (!title) return false;
    if (!projectType) return false;
    if (!municipality) return false;
    if (!address) return false;

    if (
      !Array.isArray(form.specialities) ||
      form.specialities.length === 0
    ) {
      return false;
    }

    if (!form.start_date || !form.end_date) {
      return false;
    }

    if (durationInfo.invalid) {
      return false;
    }

    return true;
  }, [
    form.title,
    form.type,
    form.municipality,
    form.address_line_1,
    form.start_date,
    form.end_date,
    form.specialities,
    durationInfo.invalid,
  ]);

  // =========================================================
  // LOAD DRAFT
  // =========================================================

  useEffect(() => {
    try {
      const rawDraft = window.localStorage.getItem(
        DRAFT_STORAGE_KEY
      );

      if (!rawDraft) {
        return;
      }

      const parsed = JSON.parse(
        rawDraft
      ) as StoredProjectDraft;

      if (
        !parsed ||
        !parsed.form ||
        ![1, 2].includes(parsed.version ?? 0)
      ) {
        window.localStorage.removeItem(
          DRAFT_STORAGE_KEY
        );

        return;
      }

      const validSpecialityCodes = new Set(
        PROJECT_SPECIALITIES.map(
          (item) => item.value
        )
      );

      const storedSpecialities = Array.isArray(
        parsed.form.specialities
      )
        ? parsed.form.specialities.filter(
            (value): value is ProjectSpeciality =>
              typeof value === "string" &&
              validSpecialityCodes.has(
                value as ProjectSpeciality
              )
          )
        : [];

      setForm({
        ...INITIAL_PROJECT,
        ...parsed.form,
        specialities: [
          ...new Set(storedSpecialities),
        ],
        teamMembers: Array.isArray(
          parsed.form.teamMembers
        )
          ? parsed.form.teamMembers
          : [],
      });

      setHasDraft(true);

      if (parsed.savedAt) {
        const savedDate = new Date(parsed.savedAt);

        if (!Number.isNaN(savedDate.getTime())) {
          setDraftSavedAt(savedDate);
        }
      }
    } catch (error) {
      console.error(
        "[NewProject] Failed to load draft:",
        error
      );

      try {
        window.localStorage.removeItem(
          DRAFT_STORAGE_KEY
        );
      } catch {
        // Ignore storage errors.
      }
    } finally {
      setDraftLoaded(true);
      initialLoadRef.current = false;
    }
  }, []);

  // =========================================================
  // PERSIST DRAFT
  // =========================================================

  const persistDraft = useCallback(
    (currentForm: ProjectFormState) => {
      const savedAt = new Date().toISOString();

      const draft: StoredProjectDraft = {
        version: DRAFT_VERSION,
        form: currentForm,
        savedAt,
      };

      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(draft)
      );

      setHasDraft(true);
      setDraftSavedAt(new Date(savedAt));
      setDraftSaveError(null);
    },
    []
  );

  // =========================================================
  // MANUAL DRAFT SAVE
  // =========================================================

  const handleSaveDraft = useCallback(async () => {
    if (savingDraft || submitting || submitted) {
      return;
    }

    clearAutoSaveTimeout();
    setSavingDraft(true);
    setDraftSaveError(null);
    setFormError(null);

    try {
      persistDraft(form);
    } catch (error) {
      console.error(
        "[NewProject] Save draft error:",
        error
      );

      setDraftSaveError(
        error instanceof Error
          ? error.message
          : "Não foi possível guardar o rascunho."
      );
    } finally {
      setSavingDraft(false);
    }
  }, [
    form,
    clearAutoSaveTimeout,
    persistDraft,
    savingDraft,
    submitted,
    submitting,
  ]);

  // =========================================================
  // AUTOMATIC DRAFT SAVE
  // =========================================================

  useEffect(() => {
    clearAutoSaveTimeout();

    if (
      !draftLoaded ||
      initialLoadRef.current ||
      submitted ||
      submitting ||
      savingDraft
    ) {
      return;
    }

    const hasContent =
      Boolean(String(form.title ?? "").trim()) ||
      Boolean(form.start_date) ||
      Boolean(form.end_date) ||
      Boolean(
        String(form.description ?? "").trim()
      ) ||
      form.specialities.length > 0;

    if (!hasContent) {
      return;
    }

    autoSaveTimeoutRef.current = setTimeout(() => {
      try {
        setIsAutoSaving(true);
        persistDraft(form);
      } catch (error) {
        console.error(
          "[NewProject] Auto-save error:",
          error
        );

        setDraftSaveError(
          "Não foi possível guardar automaticamente o rascunho."
        );
      } finally {
        setIsAutoSaving(false);
      }
    }, 1000);

    return clearAutoSaveTimeout;
  }, [
    form,
    draftLoaded,
    persistDraft,
    clearAutoSaveTimeout,
    savingDraft,
    submitted,
    submitting,
  ]);

  useEffect(() => {
    return clearAutoSaveTimeout;
  }, [clearAutoSaveTimeout]);

  // =========================================================
  // FORM CHANGES
  // =========================================================

  function handleFormChange(
    changes: Partial<ProjectFormState>
  ) {
    setForm((previous) => ({
      ...previous,
      ...changes,
    }));

    setFormError(null);
    setDraftSaveError(null);
  }

  // =========================================================
  // SPECIALITY SELECTION
  // =========================================================

  function toggleSpeciality(
    speciality: ProjectSpeciality
  ) {
    setForm((previous) => {
      const alreadySelected =
        previous.specialities.includes(speciality);

      const specialities = alreadySelected
        ? previous.specialities.filter(
            (item) => item !== speciality
          )
        : [...previous.specialities, speciality];

      return {
        ...previous,
        specialities,
      };
    });

    setFormError(null);
    setDraftSaveError(null);
  }

  // =========================================================
  // NAVIGATION
  // =========================================================

  const scrollToSection = useCallback(
    (section: SectionKey) => {
      const element = sectionRefs.current[section];

      if (!element) {
        return;
      }

      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    },
    []
  );

  // =========================================================
  // CREATE PROJECT
  // =========================================================

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting || savingDraft || submitted) {
      return;
    }

    setFormError(null);

    if (!isComplete) {
      setFormError(
        "Preencha todos os campos obrigatórios antes de criar o projecto."
      );

      return;
    }

    setSubmitting(true);

    try {
      clearAutoSaveTimeout();

      const payload = prepareProjectPayload(form);

      const { project } = await createProjectAction(payload);

      if (!project?.project_id) {
        throw new Error(
          "O projecto foi criado, mas o ID não foi retornado."
        );
      }

      try {
        window.localStorage.removeItem(
          DRAFT_STORAGE_KEY
        );
      } catch {
        // Ignore storage errors.
      }

      setHasDraft(false);
      setDraftSavedAt(null);
      setDraftSaveError(null);

      setCreatedProjectId(project.project_id);
      setCreatedProjectCode(
        project.project_code ?? null
      );

      setSubmitted(true);
    } catch (error) {
      console.error(
        "[NewProject] Create project error:",
        error
      );

      setFormError(
        error instanceof Error
          ? error.message
          : "Não foi possível criar o projecto."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // =========================================================
  // DRAFT ACTIONS
  // =========================================================

  function discardDraft() {
    if (submitting || savingDraft) {
      return;
    }

    clearAutoSaveTimeout();

    try {
      window.localStorage.removeItem(
        DRAFT_STORAGE_KEY
      );
    } catch (error) {
      console.error(
        "[NewProject] Failed to discard draft:",
        error
      );
    }

    setForm(INITIAL_PROJECT);
    setHasDraft(false);
    setDraftSavedAt(null);
    setDraftSaveError(null);
    setFormError(null);
  }

  function resetForCreateAnother() {
    clearAutoSaveTimeout();

    try {
      window.localStorage.removeItem(
        DRAFT_STORAGE_KEY
      );
    } catch {
      // Ignore storage errors.
    }

    setForm(INITIAL_PROJECT);
    setCreatedProjectId(null);
    setCreatedProjectCode(null);
    setSubmitted(false);
    setHasDraft(false);
    setDraftSavedAt(null);
    setFormError(null);
    setDraftSaveError(null);
  }

  // =========================================================
  // CANCEL
  // =========================================================

  function handleCancelClick() {
    if (submitting || savingDraft) {
      return;
    }

    setShowCancelConfirm(true);
  }

  function confirmCancel() {
    clearAutoSaveTimeout();
    setShowCancelConfirm(false);

    router.push("/management/projects");
  }

  // =========================================================
  // SUCCESS SCREEN
  // =========================================================

  if (submitted && createdProjectId) {
    return (
      <SuccessScreen
        projectName={form.title}
        projectId={createdProjectId}
        onViewProject={() =>
          router.push(
            `/management/projects/${createdProjectId}`
          )
        }
        onCreateAnother={resetForCreateAnother}
      />
    );
  }

  // =========================================================
  // FORM
  // =========================================================

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-7xl px-4 py-8 lg:px-8"
      >
        {/* HEADER */}

        <div className="mb-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleCancelClick}
              disabled={submitting || savingDraft}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900 disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>

            <Breadcrumb
              items={BREADCRUMB_ITEMS}
              onNavigate={(href) =>
                router.push(href)
              }
            />
          </div>

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Projectos
              </p>

              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                Novo projecto
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Registe as informações principais
                do projecto, especialidades, cliente,
                localização e planeamento.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              {isAutoSaving && (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  A guardar rascunho...
                </>
              )}

              {!isAutoSaving && draftSavedAt && (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />

                  <span>
                    Guardado às{" "}
                    {draftSavedAt.toLocaleTimeString(
                      "pt-AO",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )}
                  </span>
                </>
              )}

              {!isAutoSaving &&
                !draftSavedAt &&
                hasDraft && (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Rascunho guardado
                  </>
                )}
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-6">
            {/* 01 - PROJECT INFORMATION */}

            <div
              ref={(element) => {
                sectionRefs.current.information = element;
              }}
              className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#002950] text-xs font-semibold text-white">
                    01
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Informações do projecto
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Identificação e informações
                      gerais do projecto.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <ProjectInfoSection
                  form={form}
                  onChange={handleFormChange}
                  sectionRefs={sectionRefs}
                />
              </div>
            </div>

            {/* 02 - SPECIALITIES */}

            <div
              ref={(element) => {
                sectionRefs.current.specialities = element;
              }}
              className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#002950] text-xs font-semibold text-white">
                    02
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Especialidades
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Seleccione as áreas profissionais
                      envolvidas no projecto.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="mb-4">
                  <p className="text-sm font-medium text-slate-700">
                    Especialidades envolvidas
                    <span className="ml-1 text-rose-500">
                      *
                    </span>
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Pode seleccionar uma ou várias
                    especialidades. A selecção determina
                    automaticamente a categoria do código
                    do projecto.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {PROJECT_SPECIALITIES.map(
                    (speciality) => {
                      const selected =
                        form.specialities.includes(
                          speciality.value
                        );

                      return (
                        <button
                          key={speciality.value}
                          type="button"
                          disabled={submitting}
                          aria-pressed={selected}
                          onClick={() =>
                            toggleSpeciality(
                              speciality.value
                            )
                          }
                          className={`flex min-h-14 items-center justify-between rounded-xl border px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                            selected
                              ? "border-[#002950] bg-[#002950]/5"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <span
                            className={`text-sm font-medium ${
                              selected
                                ? "text-[#002950]"
                                : "text-slate-700"
                            }`}
                          >
                            {speciality.label}
                          </span>

                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                              selected
                                ? "border-[#002950] bg-[#002950] text-white"
                                : "border-slate-300 bg-white text-transparent"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>

                <div className="mt-5 rounded-lg bg-slate-50 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Especialidades seleccionadas
                    </span>

                    <span className="text-xs font-semibold text-slate-900">
                      {form.specialities.length}
                    </span>
                  </div>

                  {form.specialities.length > 0 ? (
                    <p className="mt-2 text-sm text-slate-700">
                      {PROJECT_SPECIALITIES.filter(
                        (item) =>
                          form.specialities.includes(
                            item.value
                          )
                      )
                        .map((item) => item.label)
                        .join(" · ")}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-400">
                      Nenhuma especialidade seleccionada.
                    </p>
                  )}
                </div>

                {form.specialities.length > 0 && (
                  <p className="mt-3 text-xs text-slate-500">
                    {form.specialities.length === 1
                      ? "O código será gerado com a sigla da especialidade seleccionada."
                      : "O código será gerado com a categoria multidisciplinar MUL."}
                  </p>
                )}
              </div>
            </div>

            {/* 03 - CLIENT */}

            <div
              ref={(element) => {
                sectionRefs.current.client = element;
              }}
              className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#002950] text-xs font-semibold text-white">
                    03
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Cliente
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Associe o projecto a um cliente
                      existente ou registe um novo cliente.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <label
                  htmlFor="client_id"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Cliente
                </label>

                <select
                  id="client_id"
                  name="client_id"
                  value={form.client_id ?? ""}
                  onChange={(event) =>
                    handleFormChange({
                      client_id:
                        event.target.value || null,
                    })
                  }
                  disabled={submitting}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                >
                  <option value="">
                    {clients.length === 0
                      ? "Não existem clientes disponíveis"
                      : "Seleccionar cliente"}
                  </option>

                  {clients.map((client) => (
                    <option
                      key={client.client_id}
                      value={client.client_id}
                    >
                      {client.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/management/clients/create-client"
                    )
                  }
                  disabled={submitting}
                  className="mt-3 text-sm font-medium text-slate-700 underline underline-offset-4 transition hover:text-slate-900 disabled:opacity-50"
                >
                  + Adicionar novo cliente
                </button>

                <p className="mt-2 text-xs text-slate-400">
                  Se o cliente ainda não estiver
                  registado, pode adicioná-lo e depois
                  associá-lo ao projecto.
                </p>
              </div>
            </div>

            {/* 04 - LOCATION */}

            <div
              ref={(element) => {
                sectionRefs.current.location = element;
              }}
              className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#002950] text-xs font-semibold text-white">
                    04
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Localização
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Defina a localização física do
                      projecto.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <LocationSection
                  form={form}
                  onChange={handleFormChange}
                  sectionRefs={sectionRefs}
                />
              </div>
            </div>

            {/* 05 - TIMELINE */}

            <div
              ref={(element) => {
                sectionRefs.current.timeline = element;
              }}
              className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#002950] text-xs font-semibold text-white">
                    05
                  </div>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Planeamento
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Defina o período previsto para o
                      projecto.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <TimelineSection
                  form={form}
                  onChange={handleFormChange}
                  sectionRefs={sectionRefs}
                />

                {duration > 0 && (
                  <div className="mt-5 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                    <span className="text-sm text-slate-500">
                      Duração prevista
                    </span>

                    <span className="text-sm font-semibold text-slate-900">
                      {duration}{" "}
                      {duration === 1 ? "dia" : "dias"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* ERRORS */}

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                <p className="font-medium">
                  Não foi possível criar o projecto
                </p>

                <p className="mt-1">
                  {formError}
                </p>
              </div>
            )}

            {draftSaveError && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700"
              >
                {draftSaveError}
              </div>
            )}
          </div>

          {/* SIDEBAR */}

          <aside className="hidden lg:block">
            <div className="sticky top-8 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Novo projecto
                </p>

                <div className="mt-4 space-y-1">
                  {(
                    [
                      ["information", "Informações"],
                      ["specialities", "Especialidades"],
                      ["client", "Cliente"],
                      ["location", "Localização"],
                      ["timeline", "Planeamento"],
                    ] as const
                  ).map(([section, label]) => (
                    <button
                      key={section}
                      type="button"
                      onClick={() =>
                        scrollToSection(section)
                      }
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
                    >
                      <span>{label}</span>

                      <ChevronRight className="h-4 w-4 text-slate-300" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Progresso
                  </span>

                  <span className="font-mono text-sm font-semibold text-slate-900">
                    {progress}%
                  </span>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, progress)
                      )}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-400">
                  Preencha as informações obrigatórias
                  e seleccione pelo menos uma especialidade.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* FOOTER ACTIONS */}

        <div className="sticky bottom-4 z-20 mt-8 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg shadow-slate-900/5 backdrop-blur">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-slate-700">
                {isComplete
                  ? "O projecto está pronto para ser criado."
                  : "Preencha os campos obrigatórios."}
              </p>

              <p className="mt-0.5 text-xs text-slate-400">
                Pode guardar o progresso como rascunho
                a qualquer momento.
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelClick}
                disabled={submitting || savingDraft}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar
              </button>

              {hasDraft && (
                <button
                  type="button"
                  onClick={discardDraft}
                  disabled={submitting || savingDraft}
                  className="rounded-lg border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Apagar rascunho
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={submitting || savingDraft}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingDraft ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {savingDraft
                  ? "A guardar..."
                  : "Guardar rascunho"}
              </button>

              <button
                type="submit"
                disabled={
                  !isComplete ||
                  submitting ||
                  savingDraft
                }
                className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white transition ${
                  isComplete &&
                  !submitting &&
                  !savingDraft
                    ? "bg-slate-900 hover:bg-slate-800"
                    : "cursor-not-allowed bg-slate-300"
                }`}
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}

                {submitting
                  ? "A criar..."
                  : "Criar projecto"}
              </button>
            </div>
          </div>
        </div>
      </form>

      {showCancelConfirm && (
        <CancelConfirmDialog
          onKeepEditing={() =>
            setShowCancelConfirm(false)
          }
          onDiscard={confirmCancel}
        />
      )}
    </div>
  );
}
