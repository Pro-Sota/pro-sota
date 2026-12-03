import { createClient } from "@/app/lib/supabase/server";
import type { Json } from "@/app/lib/supabase/models";

type CreateProjectPayload = {
  project: Json;
  specialities: string[];
};

export async function createProject(
  payload: CreateProjectPayload
) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "create_project_with_specialities",
    {
      p_project: payload.project,
      p_specialities: payload.specialities,
    }
  );

  if (error) {
    console.error("[createProject]", error);
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error(
      "Não foi possível obter os dados do projecto criado."
    );
  }

  return {
    project: data,
  };
}