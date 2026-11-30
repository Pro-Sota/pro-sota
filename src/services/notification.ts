
import "server-only";

import { createClient } from "@/app/lib/supabase/server";

export type NotificationType =
  | "revision"
  | "deadline"
  | "approval"
  | "document"
  | "task"
  | "project"
  | "message"
  | "mention"
  | "system";

export type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  project: string;
  description: string;
  time: string;
  unread: boolean;
  created_at: string;
  action_url: string | null;
};

const NOTIFICATION_TYPES: readonly NotificationType[] = [
  "revision",
  "deadline",
  "approval",
  "document",
  "task",
  "project",
  "message",
  "mention",
  "system",
];

const relativeTimeFormatter = new Intl.RelativeTimeFormat("pt-PT", {
  numeric: "auto",
});

function normalizeNotificationType(value: string): NotificationType {
  return NOTIFICATION_TYPES.includes(value as NotificationType)
    ? (value as NotificationType)
    : "system";
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diffSeconds = Math.round(
    (date.getTime() - Date.now()) / 1000,
  );

  const abs = Math.abs(diffSeconds);

  if (abs < 60) return "agora mesmo";

  if (abs < 3600) {
    return relativeTimeFormatter.format(
      Math.round(diffSeconds / 60),
      "minute",
    );
  }

  if (abs < 86400) {
    return relativeTimeFormatter.format(
      Math.round(diffSeconds / 3600),
      "hour",
    );
  }

  if (abs < 2592000) {
    return relativeTimeFormatter.format(
      Math.round(diffSeconds / 86400),
      "day",
    );
  }

  return date.toLocaleDateString("pt-PT", {
    timeZone: "Africa/Luanda",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function getNotifications(
  limit = 100,
): Promise<NotificationItem[]> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return [];
  }

  const safeLimit = Number.isFinite(limit)
    ? Math.min(100, Math.max(1, Math.floor(limit)))
    : 100;

  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("notifications")
    .select(`
      notification_id,
      type,
      title,
      description,
      action_url,
      is_read,
      created_at,
      projects!notifications_project_id_fkey (
        title
      )
    `)
    .eq("recipient_id", user.id)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error) {
    console.error("getNotifications:", {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });

    return [];
  }

  return (data ?? []).map((row) => {
    const project = Array.isArray(row.projects)
      ? row.projects[0]
      : row.projects;

    const createdAt = row.created_at ?? "";

    return {
      id: row.notification_id,
      type: normalizeNotificationType(row.type),
      title: row.title,
      project: project?.title ?? "",
      description: row.description ?? "",
      time: createdAt ? formatRelativeTime(createdAt) : "",
      unread: !row.is_read,
      created_at: createdAt,
      action_url: row.action_url,
    };
  });
}
