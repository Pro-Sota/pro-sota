
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/app/lib/supabase/server";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type StageStatus =
  | "not_started"
  | "in_progress"
  | "completed";

/**
 * Only editable stage information.
 *
 * Status, progress and actual dates are execution data.
 * They must be derived from task activity, not manually edited.
 */
export type PhaseStageInput = {
  name: string;
  description?: string | null;
  planned_start?: string | null;
  planned_end?: string | null;
  sort_order?: number;
};

export type PhaseStageUpdate = Partial<PhaseStageInput>;

type ActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

type SavePhaseStageInput = {
  projectId: string;
  phaseId: string;
  stageId: string | null;
  name: string;
  description: string | null;
  planned_start: string | null;
  planned_end: string | null;
  sort_order: number;
};

type SavePhaseStageResult =
  | { success: true; stageId: string }
  | { success: false; error: string };

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function fail(message: string): ActionResult<never> {
  return { success: false, error: message };
}

function normalizeDate(value?: string | null): string | null {
  return value?.trim() || null;
}

function validateStage(
  input: PhaseStageInput | PhaseStageUpdate,
): string | null {
  if ("name" in input && input.name !== undefined) {
    const name = input.name.trim();

    if (!name) {
      return "O nome da etapa é obrigatório.";
    }

    if (name.length > 150) {
      return "O nome da etapa não pode exceder 150 caracteres.";
    }
  }

  if (
    input.sort_order !== undefined &&
    (!Number.isInteger(input.sort_order) || input.sort_order < 0)
  ) {
    return "A ordem da etapa deve ser um número inteiro igual ou superior a zero.";
  }

  const plannedStart = normalizeDate(input.planned_start);
  const plannedEnd = normalizeDate(input.planned_end);

  if (
    plannedStart &&
    Number.isNaN(Date.parse(plannedStart))
  ) {
    return "A data prevista de início é inválida.";
  }

  if (
    plannedEnd &&
    Number.isNaN(Date.parse(plannedEnd))
  ) {
    return "A data prevista de conclusão é inválida.";
  }

  if (
    plannedStart &&
    plannedEnd &&
    plannedStart > plannedEnd
  ) {
    return "A data prevista de início não pode ser posterior à data prevista de conclusão.";
  }

  return null;
}

async function getAuthorizedClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      error: "Sessão inválida. Inicie sessão novamente.",
    } as const;
  }

  return { supabase, user } as const;
}

/**
 * Only fields that users are allowed to edit are included here.
 * Execution fields are deliberately excluded.
 */
function buildStagePayload(input: PhaseStageInput | PhaseStageUpdate) {
  const payload: Record<string, unknown> = {};

  if (input.name !== undefined) {
    payload.name = input.name.trim();
  }

  if (input.description !== undefined) {
    payload.description = input.description?.trim() || null;
  }

  if (input.planned_start !== undefined) {
    payload.planned_start = normalizeDate(input.planned_start);
  }

  if (input.planned_end !== undefined) {
    payload.planned_end = normalizeDate(input.planned_end);
  }

  if (input.sort_order !== undefined) {
    payload.sort_order = input.sort_order;
  }

  return payload;
}

/* -------------------------------------------------------------------------- */
/* Create stage                                                               */
/* -------------------------------------------------------------------------- */

export async function createPhaseStage(
  phaseId: string,
  input: PhaseStageInput,
): Promise<ActionResult> {
  if (!phaseId) {
    return fail("A fase do projecto é obrigatória.");
  }

  const validationError = validateStage(input);

  if (validationError) {
    return fail(validationError);
  }

  const auth = await getAuthorizedClient();

  if ("error" in auth) {
    return fail(auth.error || "Erro de autenticação.");
  }

  const { supabase } = auth;

  const { data: phase, error: phaseError } = await supabase
    .from("project_phases")
    .select("phase_id, project_id")
    .eq("phase_id", phaseId)
    .maybeSingle();

  if (phaseError) {
    console.error("createPhaseStage phase:", phaseError.message);
    return fail("Não foi possível verificar a fase do projecto.");
  }

  if (!phase) {
    return fail("A fase não existe ou não tem acesso a ela.");
  }

  const payload = {
    phase_id: phaseId,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    planned_start: normalizeDate(input.planned_start),
    planned_end: normalizeDate(input.planned_end),
    sort_order: input.sort_order ?? 0,
  };

  const { data, error } = await supabase
    .from("phase_stages")
    .insert(payload)
    .select("*")
    .single();
  if (error) {
    console.error("createPhaseStage:", error);
    return fail("Não foi possível adicionar a etapa.");
  }

  revalidatePath(`/management/projects/${phase.project_id}`);

  return {
    success: true,
    data,
  };
}

/* -------------------------------------------------------------------------- */
/* Update stage                                                               */
/* -------------------------------------------------------------------------- */

export async function updatePhaseStage(
  stageId: string,
  input: PhaseStageUpdate,
): Promise<ActionResult> {
  if (!stageId) {
    return fail("A etapa é obrigatória.");
  }

  const validationError = validateStage(input);

  if (validationError) {
    return fail(validationError);
  }

  const updates = buildStagePayload(input);

  if (Object.keys(updates).length === 0) {
    return fail("Não existem alterações para guardar.");
  }

  const auth = await getAuthorizedClient();

  if ("error" in auth) {
    return fail(auth.error || "Erro de autenticação.");
  }

  const { supabase } = auth;

  const { data: stage, error: stageError } = await supabase
    .from("phase_stages")
    .select("stage_id, phase_id")
    .eq("stage_id", stageId)
    .maybeSingle();

  if (stageError) {
    console.error("updatePhaseStage stage:", stageError.message);
    return fail("Não foi possível verificar a etapa.");
  }

  if (!stage) {
    return fail("A etapa não existe ou não tem acesso a ela.");
  }

  const { data: phase, error: phaseError } = await supabase
    .from("project_phases")
    .select("project_id")
    .eq("phase_id", stage.phase_id)
    .maybeSingle();

  if (phaseError) {
    console.error("updatePhaseStage phase:", phaseError.message);
    return fail("Não foi possível localizar a fase.");
  }

  if (!phase) {
    return fail("Não foi possível localizar a fase.");
  }

  const { data, error } = await supabase
    .from("phase_stages")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("stage_id", stageId)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("updatePhaseStage:", error);
    return fail("Não foi possível actualizar a etapa.");
  }

  if (!data) {
    return fail("A etapa não foi actualizada. Verifique as permissões.");
  }

  revalidatePath(`/management/projects/${phase.project_id}`);

  return {
    success: true,
    data,
  };
}

/* -------------------------------------------------------------------------- */
/* Update stage status                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Kept temporarily to avoid breaking existing imports.
 *
 * Stage status and progress must eventually be calculated from tasks.
 * This action intentionally no longer permits manual updates.
 *
 * Remove this export after migrating all its callers.
 */
export async function updatePhaseStageStatus(
  _stageId: string,
  _status: StageStatus,
  _progress?: number,
): Promise<ActionResult> {
  return fail(
    "O estado e o progresso da etapa são determinados automaticamente pelas tarefas.",
  );
}

/* -------------------------------------------------------------------------- */
/* Delete stage                                                               */
/* -------------------------------------------------------------------------- */

export async function deletePhaseStage(
  stageId: string,
): Promise<ActionResult<{ stage_id: string }>> {
  if (!stageId) {
    return fail("A etapa é obrigatória.");
  }

  const auth = await getAuthorizedClient();

  if ("error" in auth) {
    return fail(auth.error || "Erro de autenticação.");
  }

  const { supabase } = auth;

  const { data: stage, error: stageError } = await supabase
    .from("phase_stages")
    .select("stage_id, phase_id")
    .eq("stage_id", stageId)
    .maybeSingle();

  if (stageError) {
    console.error("deletePhaseStage stage:", stageError.message);
    return fail("Não foi possível verificar a etapa.");
  }

  if (!stage) {
    return fail("A etapa não existe ou não tem acesso a ela.");
  }

  const { data: phase, error: phaseError } = await supabase
    .from("project_phases")
    .select("project_id")
    .eq("phase_id", stage.phase_id)
    .maybeSingle();

  if (phaseError) {
    console.error("deletePhaseStage phase:", phaseError.message);
    return fail("Não foi possível localizar a fase.");
  }

  if (!phase) {
    return fail("Não foi possível localizar a fase.");
  }

  const { data: deleted, error } = await supabase
    .from("phase_stages")
    .delete()
    .eq("stage_id", stageId)
    .select("stage_id")
    .maybeSingle();

  if (error) {
    console.error("deletePhaseStage:", error);
    return fail("Não foi possível eliminar a etapa.");
  }

  if (!deleted) {
    return fail("A etapa não foi eliminada. Verifique as permissões.");
  }

  revalidatePath(`/management/projects/${phase.project_id}`);

  return {
    success: true,
    data: {
      stage_id: deleted.stage_id,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Save stage (StageModal)                                                    */
/* -------------------------------------------------------------------------- */

export async function savePhaseStage(
  input: SavePhaseStageInput,
): Promise<SavePhaseStageResult> {
  const auth = await getAuthorizedClient();

  if ("error" in auth) {
    return {
      success: false,
      error: auth.error ?? "Sessão inválida. Inicie sessão novamente.",
    };
  }

  const { supabase } = auth;

  if (!input.projectId || !input.phaseId) {
    return {
      success: false,
      error: "Não foi possível identificar o projecto ou a fase.",
    };
  }

  const validationError = validateStage({
    name: input.name,
    description: input.description,
    planned_start: input.planned_start,
    planned_end: input.planned_end,
    sort_order: input.sort_order,
  });

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  // Verify that the phase belongs to the requested project.
  const { data: phase, error: phaseError } = await supabase
    .from("project_phases")
    .select("phase_id")
    .eq("phase_id", input.phaseId)
    .eq("project_id", input.projectId)
    .maybeSingle();

  if (phaseError) {
    console.error("savePhaseStage phase:", phaseError.message);

    return {
      success: false,
      error: "Não foi possível verificar a fase do projecto.",
    };
  }

  if (!phase) {
    return {
      success: false,
      error: "A fase não existe ou não pertence a este projecto.",
    };
  }

  const payload = {
    phase_id: input.phaseId,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    planned_start: normalizeDate(input.planned_start),
    planned_end: normalizeDate(input.planned_end),
    sort_order: input.sort_order,
    updated_at: new Date().toISOString(),
  };

  if (input.stageId) {
    const { data: existingStage, error: existingError } =
      await supabase
        .from("phase_stages")
        .select("stage_id")
        .eq("stage_id", input.stageId)
        .eq("phase_id", input.phaseId)
        .maybeSingle();

    if (existingError) {
      console.error("savePhaseStage verification:", existingError.message);

      return {
        success: false,
        error: "Não foi possível verificar a etapa.",
      };
    }

    if (!existingStage) {
      return {
        success: false,
        error: "A etapa não existe ou não pertence a esta fase.",
      };
    }

    const { data, error } = await supabase
      .from("phase_stages")
      .update(payload)
      .eq("stage_id", input.stageId)
      .eq("phase_id", input.phaseId)
      .select("stage_id")
      .maybeSingle();

    if (error) {
      console.error("savePhaseStage update:", error);

      return {
        success: false,
        error: "Não foi possível actualizar a etapa na base de dados.",
      };
    }

    if (!data) {
      return {
        success: false,
        error: "A etapa não foi actualizada. Verifique as permissões.",
      };
    }

    revalidatePath(`/management/projects/${input.projectId}`);

    return {
      success: true,
      stageId: data.stage_id,
    };
  }

  const { data, error } = await supabase
    .from("phase_stages")
    .insert(payload)
    .select("stage_id")
    .single();

  if (error) {
    console.error("savePhaseStage insert:", error);

    return {
      success: false,
      error: "Não foi possível adicionar a etapa à base de dados.",
    };
  }

  revalidatePath(`/management/projects/${input.projectId}`);

  return {
    success: true,
    stageId: data.stage_id,
  };
}
