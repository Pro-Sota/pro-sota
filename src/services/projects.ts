
import "server-only";

import { createClient } from "@/app/lib/supabase/server";

async function getSupabase() {
  return createClient();
}

/* -------------------------------------------------------------------------- */
/* Project phases                                                             */
/* -------------------------------------------------------------------------- */

export async function getProjectPhases(projectId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getPhase(phaseId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select("*")
    .eq("phase_id", phaseId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getProjectPhasesWithDeliverables(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select(`
      *,
      deliverables (*)
    `)
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Deliverables                                                               */
/* -------------------------------------------------------------------------- */

export async function getPhaseDeliverables(phaseId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("deliverables")
    .select("*")
    .eq("phase_id", phaseId)
    .order("due_date", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getDeliverable(deliverableId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("deliverables")
    .select("*")
    .eq("id", deliverableId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Returns deliverables with their parent phase and its stages.
 * Stages belong to the phase, not directly to the deliverable.
 */
export async function getDeliverablesWithStages(
  phaseId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("deliverables")
    .select(`
      *,
      project_phases (
        phase_id,
        phase_stages (*)
      )
    `)
    .eq("phase_id", phaseId)
    .order("due_date", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Phase stages                                                               */
/* -------------------------------------------------------------------------- */

export async function getStage(stageId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("phase_stages")
    .select("*")
    .eq("stage_id", stageId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getPhaseStages(phaseId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("phase_stages")
    .select("*")
    .eq("phase_id", phaseId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Returns stages belonging to the deliverable's phase.
 */
export async function getDeliverableStages(
  deliverableId: string
) {
  const supabase = await getSupabase();

  const { data: deliverable, error: deliverableError } =
    await supabase
      .from("deliverables")
      .select("phase_id")
      .eq("id", deliverableId)
      .single();

  if (deliverableError) {
    throw new Error(deliverableError.message);
  }

  if (!deliverable.phase_id) return [];

  const { data, error } = await supabase
    .from("phase_stages")
    .select("*")
    .eq("phase_id", deliverable.phase_id)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getProjectStages(projectId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("phase_stages")
    .select(`
      *,
      project_phases!inner (
        phase_id,
        project_id
      )
    `)
    .eq("project_phases.project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getIncompleteProjectStages(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("phase_stages")
    .select(`
      *,
      project_phases!inner (
        phase_id,
        name,
        project_id
      )
    `)
    .eq("project_phases.project_id", projectId)
    .neq("status", "completed")
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Deliverable status                                                         */
/* -------------------------------------------------------------------------- */

export async function getOverdueDeliverables(
  projectId: string
) {
  const supabase = await getSupabase();

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const { data, error } = await supabase
    .from("deliverables")
    .select(`
      *,
      project_phases!inner (
        phase_id,
        name,
        project_id
      )
    `)
    .eq("project_phases.project_id", projectId)
    .lt("due_date", today)
    .neq("status", "completed")
    .order("due_date", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getUpcomingDeliverables(
  projectId: string,
  limit = 10
) {
  const supabase = await getSupabase();

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const { data, error } = await supabase
    .from("deliverables")
    .select(`
      *,
      project_phases!inner (
        phase_id,
        name,
        project_id
      )
    `)
    .eq("project_phases.project_id", projectId)
    .gte("due_date", today)
    .neq("status", "completed")
    .order("due_date", { ascending: true })
    .limit(Math.max(1, Math.trunc(limit)));

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Milestones                                                                 */
/* -------------------------------------------------------------------------- */

export async function getProjectMilestones(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("project_id", projectId)
    .order("date", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getPhaseMilestones(phaseId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("phase_id", phaseId)
    .order("date", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Phase status                                                               */
/* -------------------------------------------------------------------------- */

export async function getActiveProjectPhases(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select("*")
    .eq("project_id", projectId)
    .eq("status", "in_progress")
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getCompletedProjectPhases(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select("*")
    .eq("project_id", projectId)
    .eq("status", "completed")
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Complete project hierarchy                                                 */
/* -------------------------------------------------------------------------- */

export async function getProjectPhaseTree(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select(`
      *,
      phase_stages (*),
      deliverables (*),
      milestones (*)
    `)
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true })
    .order("sort_order", {
      referencedTable: "phase_stages",
      ascending: true,
    });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Progress                                                                   */
/* -------------------------------------------------------------------------- */

export async function getProjectProgress(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select(`
      phase_id,
      name,
      status,
      progress,
      phase_stages (
        stage_id,
        status,
        progress,
        weight
      )
    `)
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getPhaseProgress(phaseId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("project_phases")
    .select(`
      phase_id,
      name,
      status,
      progress,
      phase_stages (
        stage_id,
        status,
        progress,
        weight
      )
    `)
    .eq("phase_id", phaseId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getPhaseStats(phaseId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("phase_stages")
    .select("stage_id, status, progress, weight")
    .eq("phase_id", phaseId);

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Activity                                                                   */
/* -------------------------------------------------------------------------- */

export async function getProjectActivity(
  projectId: string
) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

/* -------------------------------------------------------------------------- */
/* Project and clients                                                        */
/* -------------------------------------------------------------------------- */

export async function getProjectById(projectId: string) {
  const supabase = await getSupabase();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function getProjectClient(
  projectId: string
): Promise<{ id: string; name: string }[]> {
  const supabase = await getSupabase();

  const project = await getProjectById(projectId);

  if (!project) return [];

  // Preserves the existing client-list behaviour.
  const { data, error } = await supabase
    .from("clients")
    .select(`
      client_id,
      name,
      first_name,
      last_name,
      organization_name
    `)
    .is("deleted_at", null)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((client) => ({
    id: client.client_id,
    name:
      client.name?.trim() ||
      client.organization_name?.trim() ||
      [client.first_name, client.last_name]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      "Cliente sem nome",
  }));
}
