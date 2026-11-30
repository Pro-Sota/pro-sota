import "server-only";

import { createClient } from "@/app/lib/supabase/server";
import { getTask } from "./tasks";

export async function submitTaskWork(
  taskId: string,
  notes: string,
) {
  const supabase = await createClient();

  const submitTaskWorkRpc = supabase.rpc as unknown as (
    functionName: "submit_task_work",
    args: { p_task_id: string; p_notes: string | null },
  ) => Promise<{ error: { message: string } | null }>;

  const { error } = await submitTaskWorkRpc("submit_task_work", {
    p_task_id: taskId,
    p_notes: notes.trim() || null,
  });

  if (error) {
    throw new Error(`Não foi possível submeter o trabalho: ${error.message}`);
  }

  return getTask(taskId);
}

export async function reviewTaskWork(
  submissionId: string,
  decision: "approved" | "changes_requested",
  notes: string,
) {
  const supabase = await createClient();

  const reviewTaskWorkRpc = supabase.rpc as unknown as (
    functionName: "review_task_work",
    args: {
      p_submission_id: string;
      p_decision: "approved" | "changes_requested";
      p_notes: string | null;
    },
  ) => Promise<{ data: string | null; error: { message: string } | null }>;

  const { data: taskId, error } = await reviewTaskWorkRpc(
    "review_task_work",
    {
      p_submission_id: submissionId,
      p_decision: decision,
      p_notes: notes.trim() || null,
    },
  );

  if (error || !taskId) {
    throw new Error(
      `Não foi possível rever o trabalho: ${error?.message ?? "Erro desconhecido."}`,
    );
  }

  return getTask(taskId);
}