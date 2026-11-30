"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { DatabaseWithRpc } from "@/app/lib/supabase/database_with_rpc";
import { createClient } from "@/app/lib/supabase/server";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type ActionResult = {
  success: boolean;
  message: string;
};

const NOTIFICATIONS_PATH = "/management/notifications";
const MESSAGES_PATH = "/management/messages";

const SESSION_EXPIRED: ActionResult = {
  success: false,
  message: "Sessão expirada. Inicie sessão novamente.",
};

/* -------------------------------------------------------------------------- */
/* Authentication                                                             */
/* -------------------------------------------------------------------------- */

async function getAuthenticated() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  return {
    supabase,
    user: error ? null : user,
  };
}

/* -------------------------------------------------------------------------- */
/* Notifications                                                              */
/* -------------------------------------------------------------------------- */

export async function markNotificationReadAction(
  notificationId: string
): Promise<ActionResult> {
  const id = notificationId?.trim();

  if (!id) {
    return {
      success: false,
      message: "Notificação inválida.",
    };
  }

  const { supabase, user } = await getAuthenticated();

  if (!user) {
    return SESSION_EXPIRED;
  }

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("notification_id", id)
    .eq("recipient_id", user.id)
    .eq("is_read", false);

  if (error) {
    console.error("markNotificationReadAction:", error);

    return {
      success: false,
      message: "Não foi possível marcar a notificação como lida.",
    };
  }

  revalidatePath(NOTIFICATIONS_PATH);

  return {
    success: true,
    message: "Notificação marcada como lida.",
  };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const { supabase, user } = await getAuthenticated();

  if (!user) {
    return SESSION_EXPIRED;
  }

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("recipient_id", user.id)
    .eq("is_read", false);

  if (error) {
    console.error("markAllNotificationsReadAction:", error);

    return {
      success: false,
      message: "Não foi possível marcar todas as notificações como lidas.",
    };
  }

  revalidatePath(NOTIFICATIONS_PATH);

  return {
    success: true,
    message: "Todas as notificações foram marcadas como lidas.",
  };
}

/* -------------------------------------------------------------------------- */
/* Conversations                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Mark incoming messages and conversation notifications as read.
 * The RPC must enforce that the authenticated user can access the conversation.
 */
export async function markConversationReadAction(
  conversationId: string
): Promise<ActionResult> {
  const id = conversationId?.trim();

  if (!id) {
    return {
      success: false,
      message: "Conversa inválida.",
    };
  }

  const { supabase, user } = await getAuthenticated();

  if (!user) {
    return SESSION_EXPIRED;
  }

  const typedSupabase =
    supabase as unknown as SupabaseClient<DatabaseWithRpc>;

  const { error } = await typedSupabase.rpc(
    "mark_conversation_read",
    {
      p_conversation_id: id,
    }
  );

  if (error) {
    console.error("markConversationReadAction:", error);

    return {
      success: false,
      message: "Não foi possível actualizar a conversa.",
    };
  }

  revalidatePath(NOTIFICATIONS_PATH);
  revalidatePath(MESSAGES_PATH);

  return {
    success: true,
    message: "Conversa marcada como lida.",
  };
}