
"use server";

import { createProject } from "@/services/new_project";

type CreateProjectInput = Parameters<
  typeof createProject
>[0];

export async function createProjectAction(
  payload: CreateProjectInput
) {
  return await createProject(payload);
}
