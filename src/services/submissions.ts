
"use server";

import { createClient } from "@/app/lib/supabase/server";
import type { Database } from "@/app/lib/supabase/models";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type SubmissionRow =
  Database["public"]["Tables"]["submissions"]["Row"];

type SubmissionUpdate =
  Database["public"]["Tables"]["submissions"]["Update"];

type SubmissionInsert =
  Database["public"]["Tables"]["submissions"]["Insert"];

type SubmissionFileInsert =
  Database["public"]["Tables"]["submission_files"]["Insert"];

type ProfileName = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "profile_id" | "first_name" | "last_name"
>;

export type SubmissionType =
  | "design"
  | "technical"
  | "client_approval"
  | "permit";

export type SubmissionStatus =
  | "draft"
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "changes_requested";

export type SubmissionDecision =
  | "under_review"
  | "approved"
  | "rejected"
  | "changes_requested";

export type SubmissionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export type Submission = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  type: SubmissionType;
  status: SubmissionStatus;
  submitted_by: string;
  submitted_by_name: string;
  submitted_at: string | null;
  due_date: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  notes: string | null;
  revision_number: number;
  created_at: string;
  updated_at: string;
};

export type SubmissionFile =
  Database["public"]["Tables"]["submission_files"]["Row"];

export type ProjectDocument =
  Database["public"]["Tables"]["documents"]["Row"];

export type CreateSubmissionInput = {
  projectId: string;
  documentIds: string[];
  type: SubmissionType;
  title?: string;
  description?: string;
  dueDate?: string | null;
};

export type UpdateSubmissionInput = {
  title?: string;
  description?: string | null;
  type?: SubmissionType;
  dueDate?: string | null;
  notes?: string | null;
};

export type SubmissionReviewInput = {
  submissionId: string;
  projectId: string;
  decision: SubmissionDecision;
  notes?: string;
};

/* -------------------------------------------------------------------------- */
/* Selected submission                                                        */
/* -------------------------------------------------------------------------- */

type SubmissionWithProfile = Pick<
  SubmissionRow,
  | "submission_id"
  | "project_id"
  | "title"
  | "description"
  | "type"
  | "status"
  | "submitted_by"
  | "submitted_at"
  | "due_date"
  | "reviewed_by"
  | "reviewed_at"
  | "notes"
  | "revision_number"
  | "created_at"
  | "updated_at"
> & {
  profiles?: ProfileName | ProfileName[] | null;
};

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const SUBMISSION_SELECT = `
  submission_id,
  project_id,
  title,
  description,
  type,
  status,
  submitted_by,
  submitted_at,
  due_date,
  reviewed_by,
  reviewed_at,
  notes,
  revision_number,
  created_at,
  updated_at,
  profiles!submissions_submitted_by_fkey (
    profile_id,
    first_name,
    last_name
  )
`;

const VALID_TYPES: SubmissionType[] = [
  "design",
  "technical",
  "client_approval",
  "permit",
];

const VALID_STATUSES: SubmissionStatus[] = [
  "draft",
  "pending",
  "under_review",
  "approved",
  "rejected",
  "changes_requested",
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function isSubmissionType(
  value: string | null,
): value is SubmissionType {
  return VALID_TYPES.some((type) => type === value);
}

function isSubmissionStatus(
  value: string | null,
): value is SubmissionStatus {
  return VALID_STATUSES.some((status) => status === value);
}

function getFullName(
  profile: ProfileName | null | undefined,
): string {
  return (
    [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() || "Utilizador"
  );
}

function mapSubmission(
  row: SubmissionWithProfile,
): Submission {
  if (!isSubmissionType(row.type)) {
    throw new Error("Tipo de submissão inválido.");
  }

  if (!isSubmissionStatus(row.status)) {
    throw new Error("Estado de submissão inválido.");
  }

  const profile = Array.isArray(row.profiles)
    ? row.profiles[0]
    : row.profiles;

  return {
    id: row.submission_id,
    project_id: row.project_id,
    title: row.title,
    description: row.description,
    type: row.type,
    status: row.status,
    submitted_by: row.submitted_by ?? "",
    submitted_by_name: getFullName(profile),
    submitted_at: row.submitted_at,
    due_date: row.due_date,
    reviewed_by: row.reviewed_by,
    reviewed_at: row.reviewed_at,
    notes: row.notes,
    revision_number: row.revision_number ?? 1,
    created_at: row.created_at ?? "",
    updated_at: row.updated_at ?? "",
  };
}

async function getCurrentProfile() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Utilizador não autenticado.");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("profile_id, first_name, last_name, role_id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (error || !profile) {
    throw new Error("Perfil do utilizador não encontrado.");
  }

  return { supabase, user, profile };
}

export async function canReviewProjectSubmissions(
  projectId: string,
): Promise<boolean> {
  if (!projectId) return false;

  try {
    const { supabase, profile } = await getCurrentProfile();

    if (Number(profile.role_id) === 1) return true;

    const { data, error } = await supabase
      .from("project_members")
      .select("project_id")
      .eq("project_id", projectId)
      .eq("profile_id", profile.profile_id)
      .eq("role_id", 3)
      .maybeSingle();

    return !error && Boolean(data);
  } catch {
    return false;
  }
}

async function requireReviewer(projectId: string) {
  if (!(await canReviewProjectSubmissions(projectId))) {
    throw new Error(
      "Não tem permissão para rever submissões deste projecto.",
    );
  }
}

/* -------------------------------------------------------------------------- */
/* Documents                                                                  */
/* -------------------------------------------------------------------------- */

export async function getProjectDocuments(
  projectId: string,
): Promise<ProjectDocument[]> {
  if (!projectId) {
    throw new Error("O projecto é obrigatório.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return data ?? [];
}

/* -------------------------------------------------------------------------- */
/* Read submissions                                                           */
/* -------------------------------------------------------------------------- */

export async function getProjectSubmissions(
  projectId: string,
): Promise<Submission[]> {
  if (!projectId) {
    throw new Error("O projecto é obrigatório.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapSubmission);
}

export async function getCurrentUserProjectSubmissions(
  projectId: string,
): Promise<Submission[]> {
  if (!projectId) {
    throw new Error("O projecto é obrigatório.");
  }

  const { supabase, profile } = await getCurrentProfile();

  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("project_id", projectId)
    .eq("submitted_by", profile.profile_id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapSubmission);
}

export async function fetchAllProjectSubmissions(): Promise<
  Submission[]
> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapSubmission);
}

export async function getSubmission(
  submissionId: string,
): Promise<Submission | null> {
  if (!submissionId) {
    throw new Error("A submissão é obrigatória.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("submission_id", submissionId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data ? mapSubmission(data) : null;
}

export async function getSubmissionById(
  projectId: string,
  submissionId: string,
): Promise<Submission | null> {
  if (!projectId || !submissionId) {
    throw new Error("Projecto ou submissão inválidos.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("project_id", projectId)
    .eq("submission_id", submissionId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return data ? mapSubmission(data) : null;
}

export async function getSubmissionFiles(
  submissionId: string,
): Promise<SubmissionFile[]> {
  if (!submissionId) {
    throw new Error("A submissão é obrigatória.");
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("submission_files")
    .select("*")
    .eq("submission_id", submissionId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  return data ?? [];
}

/* -------------------------------------------------------------------------- */
/* Create submission                                                          */
/* -------------------------------------------------------------------------- */

export async function createSubmission(
  input: CreateSubmissionInput,
): Promise<Submission> {
  const {
    projectId,
    type,
    title,
    description,
    dueDate,
  } = input;

  if (!projectId) {
    throw new Error("O projecto é obrigatório.");
  }

  if (!isSubmissionType(type)) {
    throw new Error("Tipo de submissão inválido.");
  }

  const documentIds = [
    ...new Set(input.documentIds ?? []),
  ].filter(Boolean);

  if (!documentIds.length) {
    throw new Error("Seleccione pelo menos um documento.");
  }

  const { supabase, profile } = await getCurrentProfile();

  const { data: documents, error: documentsError } =
    await supabase
      .from("documents")
      .select("document_id, name, file_path")
      .eq("project_id", projectId)
      .in("document_id", documentIds);

  if (documentsError) {
    throw new Error(documentsError.message);
  }

  if (!documents || documents.length !== documentIds.length) {
    throw new Error(
      "Um ou mais documentos não pertencem a este projecto.",
    );
  }

  const firstDocument = documents[0];

  if (!firstDocument) {
    throw new Error("Nenhum documento encontrado.");
  }

  const generatedTitle =
    title?.trim() ||
    (documents.length === 1
      ? firstDocument.name
      : `${firstDocument.name} + ${documents.length - 1} documento(s)`);

  const insert: SubmissionInsert = {
    project_id: projectId,
    title: generatedTitle,
    description: description?.trim() || null,
    type,
    status: "pending",
    submitted_by: profile.profile_id,
    submitted_at: new Date().toISOString(),
    due_date: dueDate || null,
    revision_number: 1,
  };

  const { data: submission, error: submissionError } =
    await supabase
      .from("submissions")
      .insert(insert)
      .select(SUBMISSION_SELECT)
      .single();

  if (submissionError || !submission) {
    throw new Error(
      submissionError?.message ||
        "Não foi possível criar a submissão.",
    );
  }

  const files: SubmissionFileInsert[] = documents.map(
    (document) => ({
      submission_id: submission.submission_id,
      document_id: document.document_id,
      file_name: document.name,
      file_url: document.file_path,
      file_type: null,
      file_size: null,
    }),
  );

  const { error: filesError } = await supabase
    .from("submission_files")
    .insert(files);

  if (filesError) {
    const { error: cleanupError } = await supabase
      .from("submissions")
      .delete()
      .eq("submission_id", submission.submission_id)
      .eq("submitted_by", profile.profile_id);

    if (cleanupError) {
      throw new Error(
        `Falha ao associar documentos e ao reverter a submissão: ${cleanupError.message}`,
      );
    }

    throw new Error(
      `Não foi possível associar os documentos: ${filesError.message}`,
    );
  }

  return mapSubmission(submission);
}

/* -------------------------------------------------------------------------- */
/* Update submission                                                          */
/* -------------------------------------------------------------------------- */

export async function updateSubmission(
  submissionId: string,
  input: UpdateSubmissionInput,
): Promise<Submission> {
  const existing = await getSubmission(submissionId);

  if (!existing) {
    throw new Error("Submissão não encontrada.");
  }

  const { supabase, profile } = await getCurrentProfile();

  if (
    existing.submitted_by !== profile.profile_id ||
    !["draft", "changes_requested"].includes(existing.status)
  ) {
    throw new Error("Esta submissão não pode ser editada.");
  }

  const updates: SubmissionUpdate = {
    updated_at: new Date().toISOString(),
  };

  if (input.title !== undefined) {
    const title = input.title.trim();

    if (!title) {
      throw new Error("O título é obrigatório.");
    }

    updates.title = title;
  }

  if (input.description !== undefined) {
    updates.description = input.description?.trim() || null;
  }

  if (input.type !== undefined) {
    if (!isSubmissionType(input.type)) {
      throw new Error("Tipo de submissão inválido.");
    }

    updates.type = input.type;
  }

  if (input.dueDate !== undefined) {
    updates.due_date = input.dueDate;
  }

  if (input.notes !== undefined) {
    updates.notes = input.notes?.trim() || null;
  }

  const { data, error } = await supabase
    .from("submissions")
    .update(updates)
    .eq("submission_id", submissionId)
    .eq("submitted_by", profile.profile_id)
    .eq("status", existing.status)
    .select(SUBMISSION_SELECT)
    .maybeSingle();

  if (error || !data) {
    throw new Error(
      error?.message ||
        "A submissão foi alterada ou não está acessível.",
    );
  }

  return mapSubmission(data);
}

/* -------------------------------------------------------------------------- */
/* Review workflow                                                            */
/* -------------------------------------------------------------------------- */

export async function reviewSubmission(
  input: SubmissionReviewInput,
): Promise<SubmissionResult<Submission>> {
  try {
    const { submissionId, projectId, decision } = input;

    if (!submissionId || !projectId) {
      return {
        success: false,
        error: "Submissão ou projecto inválido.",
      };
    }

    if (
      ![
        "under_review",
        "approved",
        "rejected",
        "changes_requested",
      ].includes(decision)
    ) {
      return {
        success: false,
        error: "Decisão inválida.",
      };
    }

    const notes = input.notes?.trim() ?? "";

    if (
      ["rejected", "changes_requested"].includes(decision) &&
      notes.length < 3
    ) {
      return {
        success: false,
        error: "Indique uma justificação para a decisão.",
      };
    }

    await requireReviewer(projectId);

    const existing = await getSubmissionById(
      projectId,
      submissionId,
    );

    if (
      !existing ||
      !["pending", "under_review"].includes(existing.status)
    ) {
      return {
        success: false,
        error: "A submissão não está disponível para revisão.",
      };
    }

    const { supabase, profile } = await getCurrentProfile();

    const now = new Date().toISOString();

    const updates: SubmissionUpdate = {
      status: decision,
      reviewed_by: profile.profile_id,
      reviewed_at: now,
      updated_at: now,
    };

    if (input.notes !== undefined) {
      updates.notes = notes || null;
    }

    const { data, error } = await supabase
      .from("submissions")
      .update(updates)
      .eq("submission_id", submissionId)
      .eq("project_id", projectId)
      .eq("status", existing.status)
      .select(SUBMISSION_SELECT)
      .maybeSingle();

    if (error || !data) {
      return {
        success: false,
        error:
          error?.message ||
          "A submissão foi alterada ou não está acessível.",
      };
    }

    return {
      success: true,
      data: mapSubmission(data),
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Erro ao rever a submissão.",
    };
  }
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: SubmissionStatus,
): Promise<Submission> {
  const existing = await getSubmission(submissionId);

  if (!existing) {
    throw new Error("Submissão não encontrada.");
  }

  if (
    status !== "under_review" &&
    status !== "approved" &&
    status !== "rejected" &&
    status !== "changes_requested"
  ) {
    throw new Error(
      "Utilize o fluxo de edição para alterar este estado.",
    );
  }

  const result = await reviewSubmission({
    submissionId,
    projectId: existing.project_id,
    decision: status,
  });

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

export async function approveSubmission(
  submissionId: string,
): Promise<Submission> {
  return updateSubmissionStatus(submissionId, "approved");
}

export async function rejectSubmission(
  submissionId: string,
  notes?: string,
): Promise<Submission> {
  const existing = await getSubmission(submissionId);

  if (!existing) {
    throw new Error("Submissão não encontrada.");
  }

  const result = await reviewSubmission({
    submissionId,
    projectId: existing.project_id,
    decision: "rejected",
    notes,
  });

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

export async function requestSubmissionChanges(
  submissionId: string,
  notes: string,
): Promise<Submission> {
  const existing = await getSubmission(submissionId);

  if (!existing) {
    throw new Error("Submissão não encontrada.");
  }

  const result = await reviewSubmission({
    submissionId,
    projectId: existing.project_id,
    decision: "changes_requested",
    notes,
  });

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

/* -------------------------------------------------------------------------- */
/* Delete submission                                                          */
/* -------------------------------------------------------------------------- */

export async function deleteSubmission(
  submissionId: string,
): Promise<boolean> {
  const existing = await getSubmission(submissionId);

  if (!existing) {
    throw new Error("Submissão não encontrada.");
  }

  const { supabase, profile } = await getCurrentProfile();

  if (
    existing.submitted_by !== profile.profile_id ||
    !["draft", "changes_requested"].includes(existing.status)
  ) {
    throw new Error(
      "Não tem permissão para eliminar esta submissão.",
    );
  }

  const { data, error } = await supabase
    .from("submissions")
    .delete()
    .eq("submission_id", submissionId)
    .eq("submitted_by", profile.profile_id)
    .eq("status", existing.status)
    .select("submission_id")
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!data) {
    throw new Error(
      "A submissão não foi eliminada ou não está acessível.",
    );
  }

  return true;
}
