
// src/services/project_tasks.ts

import { createClient } from "@/app/lib/supabase/client";
import type { Database } from "@/app/lib/supabase/models";

/* -------------------------------------------------------------------------- */
/* Database types                                                             */
/* -------------------------------------------------------------------------- */

export type TaskRow =
  Database["public"]["Tables"]["tasks"]["Row"];

export type TaskInsert =
  Database["public"]["Tables"]["tasks"]["Insert"];

export type TaskUpdate =
  Database["public"]["Tables"]["tasks"]["Update"];

export type TaskColumnRow =
  Database["public"]["Tables"]["task_columns"]["Row"];

export type TaskColumnInsert =
  Database["public"]["Tables"]["task_columns"]["Insert"];

export type TaskMemberRow =
  Database["public"]["Tables"]["task_members"]["Row"];

/* -------------------------------------------------------------------------- */
/* UI types                                                                   */
/* -------------------------------------------------------------------------- */

export type TaskPriority =
  | "Low"
  | "Medium"
  | "High"
  | "Critical";

export type TaskMember = {
  profileId: string;
  name: string;
  jobTitle: string | null;
};

export type Task = {
  id: string;
  projectId: string | null;
  title: string;
  description: string;
  columnId: string | null;
  priority: TaskPriority;
  assignedTo: string | null;
  assignedMembers: TaskMember[];
  completed: boolean;
  startDate: string | null;
  dueDate: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  position: number;
  labels: string[];
  members: string[];
  createdAt: string;
  updatedAt: string;
};

export type TaskColumn = {
  id: string;
  column_id: string;
  title: string;
  name: string;
  projectId: string | null;
  projectName: string | null;
  position: number;
  is_completed: boolean;
};

export type TaskBoard = {
  tasks: Task[];
  columns: TaskColumn[];
};

/* -------------------------------------------------------------------------- */
/* Inputs                                                                     */
/* -------------------------------------------------------------------------- */

export type CreateTaskColumnInput = {
  project_id: string | null;
  name: string;
  position?: number;
  is_completed?: boolean;
};

export type CreateTaskInput = {
  projectId?: string | null;
  title: string;
  description?: string;
  columnId?: string | null;
  assignedTo?: string | null;
  assignedMembers?: string[];
  priority?: TaskPriority;
  completed?: boolean;
  dueDate?: string | null;
  startDate?: string | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  position?: number;
};

export type UpdateTaskInput = {
  title?: string;
  description?: string;
  columnId?: string | null;
  assignedTo?: string | null;
  assignedMembers?: string[];
  priority?: TaskPriority;
  completed?: boolean;
  dueDate?: string | null;
  startDate?: string | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  position?: number;
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function normalizeProjectId(
  projectId: string | null | undefined,
): string | null {
  const value = projectId?.trim();

  return value || null;
}

function normalizeDate(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  return value.trim() || null;
}

function normalizePriority(
  value: string,
): TaskPriority {
  switch (value) {
    case "Low":
    case "Medium":
    case "High":
    case "Critical":
      return value;

    default:
      return "Medium";
  }
}

function validatePriority(
  value: string,
): value is TaskPriority {
  return (
    value === "Low" ||
    value === "Medium" ||
    value === "High" ||
    value === "Critical"
  );
}

function validateNonNegative(
  value: number | null,
  fieldName: string,
): void {
  if (value !== null && value < 0) {
    throw new Error(
      `${fieldName} must be greater than or equal to 0.`,
    );
  }
}

function validatePosition(position: number): void {
  if (position < 0) {
    throw new Error(
      "position must be greater than or equal to 0.",
    );
  }
}

function validateDateRange(
  startDate: string | null,
  dueDate: string | null,
): void {
  if (
    startDate &&
    dueDate &&
    startDate > dueDate
  ) {
    throw new Error(
      "A data de início não pode ser posterior à data de conclusão.",
    );
  }
}

function mapTask(
  row: TaskRow,
  assignedMembers: TaskMember[] = [],
): Task {
  const firstMember =
    assignedMembers[0] ?? null;

  return {
    id: row.task_id,
    projectId: row.project_id,
    title: row.title,
    description: row.description ?? "",
    columnId: row.column_id,
    priority: normalizePriority(row.priority),

    // The database uses task_members instead of tasks.assigned_to.
    assignedTo: firstMember?.profileId ?? null,
    assignedMembers,

    completed: row.completed,
    position: row.position,
    estimatedHours: row.estimated_hours,
    actualHours: row.actual_hours,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    startDate: row.start_date,
    dueDate: row.due_date,
    labels: [],
    members: assignedMembers.map(
      (member) => member.profileId,
    ),
  };
}

function mapColumn(
  row: TaskColumnRow,
  projectName: string | null = null,
): TaskColumn {
  return {
    id: row.column_id,
    column_id: row.column_id,
    title: row.name,
    name: row.name,
    projectId: row.project_id,
    projectName,
    position: row.position,
    is_completed: row.is_completed,
  };
}

/* -------------------------------------------------------------------------- */
/* Project names                                                              */
/* -------------------------------------------------------------------------- */

async function getProjectNames(
  projectIds: string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();

  const uniqueProjectIds = [
    ...new Set(projectIds.filter(Boolean)),
  ];

  if (uniqueProjectIds.length === 0) {
    return result;
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("project_id, project_code")
    .in("project_id", uniqueProjectIds);

  if (error) {
    console.error("getProjectNames error:", error);
    throw new Error(error.message);
  }

  for (const project of data ?? []) {
    const projectCode = project.project_code?.trim();

    if (project.project_id && projectCode) {
      result.set(project.project_id, projectCode);
    }
  }

  return result;
}

/* -------------------------------------------------------------------------- */
/* Task members                                                               */
/* -------------------------------------------------------------------------- */

async function getTaskMembers(
  taskIds: string[],
): Promise<Map<string, TaskMember[]>> {
  const result = new Map<string, TaskMember[]>();

  const uniqueTaskIds = [
    ...new Set(taskIds.filter(Boolean)),
  ];

  if (uniqueTaskIds.length === 0) {
    return result;
  }

  const supabase = createClient();

  const { data: rows, error: memberError } = await supabase
    .from("task_members")
    .select("task_member_id, task_id, profile_id, created_at")
    .in("task_id", uniqueTaskIds);

  if (memberError) {
    console.error("getTaskMembers error:", memberError);
    throw new Error(memberError.message);
  }

  if (!rows?.length) {
    return result;
  }

  const profileIds = [
    ...new Set(rows.map((row) => row.profile_id)),
  ];

  if (profileIds.length === 0) {
    return result;
  }

  const { data: profiles, error: profilesError } =
    await supabase
      .from("profiles")
      .select("profile_id, first_name, last_name, job_title")
      .in("profile_id", profileIds);

  if (profilesError) {
    console.error(
      "getTaskMembers profiles error:",
      profilesError,
    );

    throw new Error(profilesError.message);
  }

  const profileMap = new Map(
    (profiles ?? []).map((profile) => [
      profile.profile_id,
      profile,
    ]),
  );

  for (const row of rows) {
    const profile = profileMap.get(row.profile_id);

    if (!profile) {
      continue;
    }

    const name =
      `${profile.first_name} ${profile.last_name}`.trim() ||
      "Utilizador";

    const member: TaskMember = {
      profileId: profile.profile_id,
      name,
      jobTitle: profile.job_title,
    };

    const existing = result.get(row.task_id) ?? [];

    existing.push(member);
    result.set(row.task_id, existing);
  }

  return result;
}

async function attachTaskMembers(
  rows: TaskRow[],
): Promise<Task[]> {
  if (rows.length === 0) {
    return [];
  }

  const membersByTask = await getTaskMembers(
    rows.map((row) => row.task_id),
  );

  return rows.map((row) =>
    mapTask(
      row,
      membersByTask.get(row.task_id) ?? [],
    ),
  );
}

/* -------------------------------------------------------------------------- */
/* Task member mutations                                                      */
/* -------------------------------------------------------------------------- */

export async function updateTaskMembers(
  taskId: string,
  profileIds: string[],
): Promise<TaskMember[]> {
  if (!taskId) {
    throw new Error("taskId is required.");
  }

  const supabase = createClient();

  const uniqueProfileIds = [
    ...new Set(profileIds.filter(Boolean)),
  ];

  const { error: deleteError } = await supabase
    .from("task_members")
    .delete()
    .eq("task_id", taskId);

  if (deleteError) {
    console.error(
      "updateTaskMembers delete error:",
      deleteError,
    );

    throw new Error(deleteError.message);
  }

  if (uniqueProfileIds.length === 0) {
    return [];
  }

  const payload: Database["public"]["Tables"]["task_members"]["Insert"][] =
    uniqueProfileIds.map((profileId) => ({
      task_id: taskId,
      profile_id: profileId,
    }));

  const { error: insertError } = await supabase
    .from("task_members")
    .insert(payload);

  if (insertError) {
    console.error(
      "updateTaskMembers insert error:",
      insertError,
    );

    throw new Error(insertError.message);
  }

  const membersByTask = await getTaskMembers([taskId]);

  return membersByTask.get(taskId) ?? [];
}

export async function getTaskAssignedMembers(
  taskId: string,
): Promise<TaskMember[]> {
  if (!taskId) {
    throw new Error("taskId is required.");
  }

  const membersByTask = await getTaskMembers([taskId]);

  return membersByTask.get(taskId) ?? [];
}

/* -------------------------------------------------------------------------- */
/* Columns                                                                    */
/* -------------------------------------------------------------------------- */

export async function getTaskColumns(
  projectId: string | null,
): Promise<TaskColumn[]> {
  const supabase = createClient();

  const normalizedProjectId =
    normalizeProjectId(projectId);

  let query = supabase
    .from("task_columns")
    .select("*")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (normalizedProjectId) {
    query = query.eq("project_id", normalizedProjectId);
  } else {
    query = query.is("project_id", null);
  }

  const { data, error } = await query;

  if (error) {
    console.error("getTaskColumns error:", error);
    throw new Error(error.message);
  }

  const rows: TaskColumnRow[] = data ?? [];

  const projectIds = rows
    .map((row) => row.project_id)
    .filter((id): id is string => id !== null);

  const projectNames = await getProjectNames(projectIds);

  return rows.map((row) =>
    mapColumn(
      row,
      row.project_id
        ? projectNames.get(row.project_id) ?? null
        : null,
    ),
  );
}

export async function getTaskColumn(
  columnId: string,
): Promise<TaskColumn> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("task_columns")
    .select("*")
    .eq("column_id", columnId)
    .single();

  if (error) {
    console.error("getTaskColumn error:", error);
    throw new Error(error.message);
  }

  if (!data.project_id) {
    return mapColumn(data);
  }

  const projectNames = await getProjectNames([
    data.project_id,
  ]);

  return mapColumn(
    data,
    projectNames.get(data.project_id) ?? null,
  );
}

export async function createTaskColumn(
  input: CreateTaskColumnInput,
): Promise<TaskColumn> {
  if (!input) {
    throw new Error("Column input is required.");
  }

  const name = input.name?.trim();

  if (!name) {
    throw new Error("O nome da coluna é obrigatório.");
  }

  const projectId = normalizeProjectId(input.project_id);
  const position = input.position ?? 0;

  validatePosition(position);

  const supabase = createClient();

  let duplicateQuery = supabase
    .from("task_columns")
    .select("column_id")
    .eq("name", name);

  if (projectId) {
    duplicateQuery = duplicateQuery.eq(
      "project_id",
      projectId,
    );
  } else {
    duplicateQuery = duplicateQuery.is(
      "project_id",
      null,
    );
  }

  const {
    data: existingColumn,
    error: existingColumnError,
  } = await duplicateQuery.maybeSingle();

  if (existingColumnError) {
    console.error(
      "createTaskColumn duplicate check error:",
      existingColumnError,
    );

    throw new Error(existingColumnError.message);
  }

  if (existingColumn) {
    throw new Error(
      `A coluna "${name}" já existe neste projecto.`,
    );
  }

  const payload: TaskColumnInsert = {
    project_id: projectId,
    name,
    position,
    is_completed: input.is_completed ?? false,
  };

  const { data, error } = await supabase
    .from("task_columns")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    console.error("createTaskColumn error:", error);

    if (error.code === "23505") {
      throw new Error(
        `A coluna "${name}" já existe neste projecto.`,
      );
    }

    throw new Error(
      error.message || "Não foi possível criar a coluna.",
    );
  }

  return mapColumn(data);
}

export async function renameTaskColumn(
  columnId: string,
  newTitle: string,
): Promise<TaskColumn> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  const trimmedTitle = newTitle?.trim();

  if (!trimmedTitle) {
    throw new Error("newTitle is required.");
  }

  const supabase = createClient();

  const { data: currentColumn, error: currentError } =
    await supabase
      .from("task_columns")
      .select("*")
      .eq("column_id", columnId)
      .single();

  if (currentError) {
    throw new Error(currentError.message);
  }

  const projectId = currentColumn.project_id;

  let duplicateQuery = supabase
    .from("task_columns")
    .select("column_id")
    .eq("name", trimmedTitle)
    .neq("column_id", columnId);

  if (projectId) {
    duplicateQuery = duplicateQuery.eq(
      "project_id",
      projectId,
    );
  } else {
    duplicateQuery = duplicateQuery.is(
      "project_id",
      null,
    );
  }

  const { data: duplicate, error: duplicateError } =
    await duplicateQuery.maybeSingle();

  if (duplicateError) {
    throw new Error(duplicateError.message);
  }

  if (duplicate) {
    throw new Error(
      `A coluna "${trimmedTitle}" já existe neste projecto.`,
    );
  }

  const { data, error } = await supabase
    .from("task_columns")
    .update({
      name: trimmedTitle,
      updated_at: new Date().toISOString(),
    })
    .eq("column_id", columnId)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapColumn(data);
}

export async function updateTaskColumnPosition(
  columnId: string,
  position: number,
): Promise<TaskColumn> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  validatePosition(position);

  const supabase = createClient();

  const { data, error } = await supabase
    .from("task_columns")
    .update({
      position,
      updated_at: new Date().toISOString(),
    })
    .eq("column_id", columnId)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  if (!data.project_id) {
    return mapColumn(data);
  }

  const projectNames = await getProjectNames([
    data.project_id,
  ]);

  return mapColumn(
    data,
    projectNames.get(data.project_id) ?? null,
  );
}

export async function updateTaskColumnCompletion(
  columnId: string,
  isCompleted: boolean,
): Promise<TaskColumn> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("task_columns")
    .update({
      is_completed: isCompleted,
      updated_at: new Date().toISOString(),
    })
    .eq("column_id", columnId)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  if (!data.project_id) {
    return mapColumn(data);
  }

  const projectNames = await getProjectNames([
    data.project_id,
  ]);

  return mapColumn(
    data,
    projectNames.get(data.project_id) ?? null,
  );
}

/**
 * The second argument is retained for backwards compatibility.
 */
export async function deleteTaskColumn(
  columnId: string,
  _columnId?: string,
): Promise<void> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  const supabase = createClient();

  const { error } = await supabase
    .from("task_columns")
    .delete()
    .eq("column_id", columnId);

  if (error) {
    console.error("deleteTaskColumn error:", error);
    throw new Error(error.message);
  }
}

/* -------------------------------------------------------------------------- */
/* Tasks                                                                      */
/* -------------------------------------------------------------------------- */

export async function getProjectTasks(
  projectId: string,
): Promise<Task[]> {
  if (!projectId?.trim()) {
    throw new Error("projectId is required.");
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return attachTaskMembers(data ?? []);
}

export async function getGeneralTasks(): Promise<Task[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .is("project_id", null)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return attachTaskMembers(data ?? []);
}

export async function getAllTasks(): Promise<Task[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return attachTaskMembers(data ?? []);
}

export async function getTaskColumnTasks(
  projectId: string | null,
  columnId: string,
): Promise<Task[]> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  const supabase = createClient();

  let query = supabase
    .from("tasks")
    .select("*")
    .eq("column_id", columnId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  const normalizedProjectId =
    normalizeProjectId(projectId);

  if (normalizedProjectId) {
    query = query.eq("project_id", normalizedProjectId);
  } else {
    query = query.is("project_id", null);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return attachTaskMembers(data ?? []);
}

/* -------------------------------------------------------------------------- */
/* Create task                                                                */
/* -------------------------------------------------------------------------- */

export async function createTask(
  input: CreateTaskInput,
): Promise<Task> {
  if (!input.title?.trim()) {
    throw new Error("Task title is required.");
  }

  const supabase = createClient();

  const projectId = normalizeProjectId(input.projectId);
  const columnId = input.columnId?.trim() || null;
  const priority = input.priority ?? "Medium";

  if (!validatePriority(priority)) {
    throw new Error("Invalid task priority.");
  }

  const startDate = normalizeDate(input.startDate);
  const dueDate = normalizeDate(input.dueDate);

  validateDateRange(startDate, dueDate);

  const estimatedHours = input.estimatedHours ?? null;
  const actualHours = input.actualHours ?? null;

  validateNonNegative(estimatedHours, "estimatedHours");
  validateNonNegative(actualHours, "actualHours");

  const position = input.position ?? 0;

  validatePosition(position);

  const payload: TaskInsert = {
    project_id: projectId,
    column_id: columnId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    priority,
    completed: input.completed ?? false,
    due_date: dueDate,
    start_date: startDate,
    estimated_hours: estimatedHours,
    actual_hours: actualHours,
    position,
  };

  const { data, error } = await supabase
    .from("tasks")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    console.error("createTask error:", error);
    throw new Error(error.message);
  }

  const requestedMembers =
    input.assignedMembers !== undefined
      ? input.assignedMembers
      : input.assignedTo
        ? [input.assignedTo]
        : [];

  if (requestedMembers.length > 0) {
    await updateTaskMembers(
      data.task_id,
      requestedMembers,
    );
  }

  return getTask(data.task_id);
}

/* -------------------------------------------------------------------------- */
/* Update task                                                                */
/* -------------------------------------------------------------------------- */

export async function updateTask(
  taskId: string,
  input: UpdateTaskInput,
): Promise<Task> {
  if (!taskId) {
    throw new Error("taskId is required.");
  }

  const supabase = createClient();

  const payload: TaskUpdate = {};

  if (input.title !== undefined) {
    const title = input.title.trim();

    if (!title) {
      throw new Error("Task title cannot be empty.");
    }

    payload.title = title;
  }

  if (input.description !== undefined) {
    payload.description =
      input.description.trim() || null;
  }

  if (input.columnId !== undefined) {
    payload.column_id = input.columnId || null;
  }

  if (input.priority !== undefined) {
    if (!validatePriority(input.priority)) {
      throw new Error("Invalid task priority.");
    }

    payload.priority = input.priority;
  }

  if (input.completed !== undefined) {
    payload.completed = input.completed;
  }

  if (input.dueDate !== undefined) {
    payload.due_date = normalizeDate(input.dueDate);
  }

  if (input.startDate !== undefined) {
    payload.start_date = normalizeDate(input.startDate);
  }

  if (input.estimatedHours !== undefined) {
    validateNonNegative(
      input.estimatedHours,
      "estimatedHours",
    );

    payload.estimated_hours = input.estimatedHours;
  }

  if (input.actualHours !== undefined) {
    validateNonNegative(
      input.actualHours,
      "actualHours",
    );

    payload.actual_hours = input.actualHours;
  }

  if (input.position !== undefined) {
    validatePosition(input.position);
    payload.position = input.position;
  }

  /* ------------------------------------------------------------------------ */
  /* Validate dates against the final values                                  */
  /* ------------------------------------------------------------------------ */

  if (
    input.startDate !== undefined ||
    input.dueDate !== undefined
  ) {
    const current = await getTask(taskId);

    const nextStart =
      input.startDate !== undefined
        ? normalizeDate(input.startDate)
        : current.startDate;

    const nextDue =
      input.dueDate !== undefined
        ? normalizeDate(input.dueDate)
        : current.dueDate;

    validateDateRange(nextStart, nextDue);
  }

  /* ------------------------------------------------------------------------ */
  /* Synchronize task members                                                 */
  /* ------------------------------------------------------------------------ */

  const shouldUpdateMembers =
    input.assignedMembers !== undefined ||
    input.assignedTo !== undefined;

  let nextMemberIds: string[] = [];

  if (input.assignedMembers !== undefined) {
    nextMemberIds = input.assignedMembers;
  } else if (input.assignedTo !== undefined) {
    nextMemberIds = input.assignedTo
      ? [input.assignedTo]
      : [];
  }

  if (
    Object.keys(payload).length === 0 &&
    !shouldUpdateMembers
  ) {
    return getTask(taskId);
  }

  if (Object.keys(payload).length > 0) {
    payload.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from("tasks")
      .update(payload)
      .eq("task_id", taskId);

    if (error) {
      console.error("updateTask error:", error);
      throw new Error(error.message);
    }
  }

  if (shouldUpdateMembers) {
    await updateTaskMembers(
      taskId,
      nextMemberIds,
    );
  }

  return getTask(taskId);
}

/* -------------------------------------------------------------------------- */
/* Get task                                                                   */
/* -------------------------------------------------------------------------- */

export async function getTask(
  taskId: string,
): Promise<Task> {
  if (!taskId) {
    throw new Error("taskId is required.");
  }

  const supabase = createClient();

  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("task_id", taskId)
    .single();

  if (error) {
    console.error("getTask error:", error);
    throw new Error(error.message);
  }

  const members = await getTaskAssignedMembers(
    data.task_id,
  );

  return mapTask(data, members);
}

/* -------------------------------------------------------------------------- */
/* Move task                                                                  */
/* -------------------------------------------------------------------------- */

export async function moveTask(
  taskId: string,
  columnId: string | null,
  position?: number,
): Promise<Task> {
  if (!taskId) {
    throw new Error("taskId is required.");
  }

  if (position !== undefined) {
    validatePosition(position);
  }

  const supabase = createClient();

  const payload: TaskUpdate = {
    column_id: columnId,
    updated_at: new Date().toISOString(),
  };

  if (position !== undefined) {
    payload.position = position;
  }

  const { error } = await supabase
    .from("tasks")
    .update(payload)
    .eq("task_id", taskId);

  if (error) {
    console.error("moveTask error:", error);
    throw new Error(error.message);
  }

  return getTask(taskId);
}

/* -------------------------------------------------------------------------- */
/* Task position                                                              */
/* -------------------------------------------------------------------------- */

export async function updateTaskPosition(
  taskId: string,
  position: number,
): Promise<Task> {
  validatePosition(position);

  return updateTask(taskId, {
    position,
  });
}

/* -------------------------------------------------------------------------- */
/* Assignment                                                                 */
/* -------------------------------------------------------------------------- */

export async function assignTask(
  taskId: string,
  assignedTo: string | null,
): Promise<Task> {
  return updateTask(taskId, {
    assignedTo,
    assignedMembers: assignedTo ? [assignedTo] : [],
  });
}

/* -------------------------------------------------------------------------- */
/* Completion                                                                 */
/* -------------------------------------------------------------------------- */

export async function updateTaskCompletion(
  taskId: string,
  completed: boolean,
): Promise<Task> {
  return updateTask(taskId, {
    completed,
  });
}

/* -------------------------------------------------------------------------- */
/* Delete task                                                                */
/* -------------------------------------------------------------------------- */

export async function deleteTask(
  taskId: string,
): Promise<void> {
  if (!taskId) {
    throw new Error("taskId is required.");
  }

  const supabase = createClient();

  const { error: membersError } = await supabase
    .from("task_members")
    .delete()
    .eq("task_id", taskId);

  if (membersError) {
    console.error(
      "deleteTask task_members error:",
      membersError,
    );

    throw new Error(membersError.message);
  }

  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("task_id", taskId);

  if (error) {
    console.error("deleteTask error:", error);
    throw new Error(error.message);
  }
}

/* -------------------------------------------------------------------------- */
/* Reordering                                                                 */
/* -------------------------------------------------------------------------- */

export async function reorderTasks(
  projectId: string | null,
  columnId: string | null,
  taskIds: string[],
): Promise<void> {
  if (!columnId) {
    throw new Error("columnId is required.");
  }

  if (!Array.isArray(taskIds)) {
    throw new Error("taskIds must be an array.");
  }

  if (taskIds.length === 0) {
    return;
  }

  const supabase = createClient();
  const now = new Date().toISOString();

  const normalizedProjectId =
    normalizeProjectId(projectId);

  const results = await Promise.all(
    taskIds.map((taskId, index) => {
      let query = supabase
        .from("tasks")
        .update({
          column_id: columnId,
          position: index,
          updated_at: now,
        })
        .eq("task_id", taskId);

      if (normalizedProjectId) {
        query = query.eq(
          "project_id",
          normalizedProjectId,
        );
      } else {
        query = query.is("project_id", null);
      }

      return query;
    }),
  );

  const failed = results.find(
    (result) => result.error,
  );

  if (failed?.error) {
    console.error("reorderTasks error:", failed.error);
    throw new Error(failed.error.message);
  }
}

export async function reorderTaskColumns(
  projectId: string | null,
  columnIds: string[],
): Promise<void> {
  if (!Array.isArray(columnIds)) {
    throw new Error("columnIds must be an array.");
  }

  if (columnIds.length === 0) {
    return;
  }

  const supabase = createClient();
  const now = new Date().toISOString();

  const normalizedProjectId =
    normalizeProjectId(projectId);

  const results = await Promise.all(
    columnIds.map((columnId, index) => {
      let query = supabase
        .from("task_columns")
        .update({
          position: index,
          updated_at: now,
        })
        .eq("column_id", columnId);

      if (normalizedProjectId) {
        query = query.eq(
          "project_id",
          normalizedProjectId,
        );
      } else {
        query = query.is("project_id", null);
      }

      return query;
    }),
  );

  const failed = results.find(
    (result) => result.error,
  );

  if (failed?.error) {
    console.error(
      "reorderTaskColumns error:",
      failed.error,
    );

    throw new Error(failed.error.message);
  }
}
