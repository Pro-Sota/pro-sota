
import "server-only";

import { createClient } from "@/app/lib/supabase/server";

export type ChatSummary = {
  id: string;
  conversationType: "direct" | "project";
  projectId: string | null;
  displayName: string;
  isOnline: boolean;
  unreadCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
  profileId: string | null;
};

export interface MessageAttachment {
  id: string;
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  url: string;
}

export interface MessageView {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  timestamp: string;
  isOwn: boolean;
  attachments?: MessageAttachment[];
}

export interface Recipient {
  profileId: string;
  name: string;
  department: string | null;
  isOnline: boolean;
}

interface Profile {
  profile_id: string;
  first_name: string | null;
  last_name: string | null;
  department?: string | null;
  status?: string | null;
}

interface ProfilePreview {
  profile_id: string;
  first_name: string | null;
  last_name: string | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;

const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function validateId(value: string, label: string) {
  if (!value || value === "undefined" || value === "null") {
    throw new Error(`${label} is required`);
  }

  if (!UUID_REGEX.test(value)) {
    throw new Error(
      `Invalid ${label.toLowerCase()} format: ${value}`,
    );
  }

  return value;
}

async function getAuthenticatedClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Unauthenticated");
  }

  return { supabase, user };
}

async function isAdmin(
  supabase: Awaited<
    ReturnType<typeof getAuthenticatedClient>
  >["supabase"],
  userId: string,
): Promise<boolean> {
  const { data, error } = await (await supabase)
    .from("profiles")
    .select("role_id")
    .eq("profile_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to verify user role: ${error.message}`,
    );
  }

  return Number(data?.role_id) === 1;
}

async function assertParticipant(
  supabase: Awaited<
    ReturnType<typeof getAuthenticatedClient>
  >["supabase"],
  conversationId: string,
  userId: string,
) {
  const { data, error } = await (await supabase)
    .from("conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", conversationId)
    .eq("profile_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Participant verification failed: ${error.message}`,
    );
  }

  if (!data) {
    throw new Error("Not a participant in this conversation");
  }
}

async function assertCanReadConversation(
  supabase: Awaited<
    ReturnType<typeof getAuthenticatedClient>
  >["supabase"],
  conversationId: string,
  userId: string,
) {
  const { data: conversation, error } = await (await supabase)
    .from("conversations")
    .select("id, conversation_type")
    .eq("id", conversationId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to verify conversation: ${error.message}`,
    );
  }

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  // Admins can read project conversations without membership.
  if (
    conversation.conversation_type === "project" &&
    await isAdmin(supabase, userId)
  ) {
    return;
  }

  await assertParticipant(
    supabase,
    conversationId,
    userId,
  );
}

/**
 * Calculates unread messages for one user in one conversation.
 *
 * Each user has an independent last_read_at value.
 * Messages sent by the current user are never counted.
 */
async function getConversationUnreadCount(
  supabase: Awaited<
    ReturnType<typeof getAuthenticatedClient>
  >["supabase"],
  conversationId: string,
  userId: string,
): Promise<number> {
  const { data: readRecord, error: readError } =
    await (await supabase)
      .from("conversation_reads")
      .select("last_read_at")
      .eq("conversation_id", conversationId)
      .eq("profile_id", userId)
      .maybeSingle();

  if (readError) {
    throw new Error(
      `Failed to load conversation read position: ${readError.message}`,
    );
  }

  let query = (await supabase)
    .from("messages")
    .select("sender_id, created_at")
    .eq("conversation_id", conversationId);

  if (readRecord?.last_read_at) {
    query = query.gt(
      "created_at",
      readRecord.last_read_at,
    );
  }

  const { data: messages, error: messagesError } =
    await query;

  if (messagesError) {
    throw new Error(
      `Failed to calculate unread messages: ${messagesError.message}`,
    );
  }

  return (messages ?? []).filter(
    (message) => message.sender_id !== userId,
  ).length;
}

/**
 * Marks a conversation as read for the authenticated user only.
 *
 * This does not change the read position of other participants.
 * Admins can also mark project conversations as read without
 * being registered as participants.
 */

/**
 * Marks a conversation and its associated message notifications
 * as read for the authenticated user only.
 *
 * Other participants' read positions and unrelated notifications
 * are not affected.
 */

export async function markConversationAsRead(
  conversationId: string,
): Promise<void> {
  validateId(conversationId, "Conversation ID");

  const { supabase, user } = await getAuthenticatedClient();

  await assertCanReadConversation(
    supabase,
    conversationId,
    user.id,
  );

  const readAt = new Date().toISOString();

  // 1. Persist the user's read position.
  const { error: conversationReadError } = await supabase
    .from("conversation_reads")
    .upsert(
      {
        conversation_id: conversationId,
        profile_id: user.id,
        last_read_at: readAt,
      },
      {
        onConflict: "conversation_id,profile_id",
      },
    );

  if (conversationReadError) {
    throw new Error(
      `Failed to mark conversation as read: ${conversationReadError.message}`,
    );
  }

  // 2. Mark only notifications associated with this conversation.
  const { error: notificationError } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: readAt,
    })
    .eq("recipient_id", user.id)
    .eq("type", "message")
    .eq("is_read", false)
    .filter(
      "metadata->>conversation_id",
      "eq",
      conversationId,
    );

  if (notificationError) {
    throw new Error(
      `Conversation was marked as read, but its notifications could not be updated: ${notificationError.message}`,
    );
  }
}



/**
 * Finds an existing direct conversation between the
 * authenticated user and another user, or creates one.
 */
export async function getOrCreateConversation(
  otherUserId: string,
): Promise<string> {
  validateId(otherUserId, "User ID");

  const { supabase, user } = await getAuthenticatedClient();

  if (user.id === otherUserId) {
    throw new Error("Cannot create a conversation with yourself");
  }

  const {
    data: ownConversations,
    error: ownConversationsError,
  } = await (await supabase)
    .from("conversation_participants")
    .select(
      `
        conversation_id,
        conversations!inner(
          id,
          conversation_type
        )
      `,
    )
    .eq("profile_id", user.id)
    .eq("conversations.conversation_type", "direct");

  if (ownConversationsError) {
    throw new Error(
      `Failed to load conversations: ${ownConversationsError.message}`,
    );
  }

  const conversationIds =
    ownConversations
      ?.map((conversation) => conversation.conversation_id)
      .filter(Boolean) ?? [];

  if (conversationIds.length > 0) {
    const {
      data: matchingParticipants,
      error: matchingParticipantsError,
    } = await (await supabase)
      .from("conversation_participants")
      .select("conversation_id, profile_id")
      .in("conversation_id", conversationIds)
      .in("profile_id", [user.id, otherUserId]);

    if (matchingParticipantsError) {
      throw new Error(
        `Failed to find existing conversation: ${matchingParticipantsError.message}`,
      );
    }

    const participantCounts = new Map<string, Set<string>>();

    for (const participant of matchingParticipants ?? []) {
      const members =
        participantCounts.get(participant.conversation_id) ??
        new Set<string>();

      members.add(participant.profile_id);

      participantCounts.set(
        participant.conversation_id,
        members,
      );
    }

    for (const [conversationId, members] of participantCounts) {
      if (
        members.size === 2 &&
        members.has(user.id) &&
        members.has(otherUserId)
      ) {
        return conversationId;
      }
    }
  }

  const {
    data: conversation,
    error: conversationError,
  } = await (await supabase)
    .from("conversations")
    .insert({
      is_group: false,
      conversation_type: "direct",
    })
    .select("id")
    .single();

  if (conversationError || !conversation) {
    throw new Error(
      `Failed to create conversation: ${conversationError?.message ?? "Unknown error"
      }`,
    );
  }

  const { error: insertError } = await (await supabase)
    .from("conversation_participants")
    .insert([
      {
        conversation_id: conversation.id,
        profile_id: user.id,
      },
      {
        conversation_id: conversation.id,
        profile_id: otherUserId,
      },
    ]);

  if (insertError) {
    await (await supabase)
      .from("conversations")
      .delete()
      .eq("id", conversation.id);

    throw new Error(
      `Failed to add conversation participants: ${insertError.message}`,
    );
  }

  return conversation.id;
}

export interface GetChatsOptions {
  conversationType: "direct" | "project";
  limit?: number;
  cursor?: string;
}

/**
 * Loads conversations and calculates unread counts for the
 * authenticated user.
 *
 * The messages query is shared by the latest-message preview
 * and unread-count calculation.
 */

export async function getChats(
  options: GetChatsOptions,
): Promise<ChatSummary[]> {
  const { supabase, user } = await getAuthenticatedClient();

  const {
    conversationType,
    limit = 20,
  } = options;

  const isProjectAdmin =
    conversationType === "project" &&
    await isAdmin(supabase, user.id);

  let conversationIds: string[] = [];

  // Non-admin users can only see conversations they participate in.
  if (!isProjectAdmin) {
    const {
      data: participantRows,
      error: participantError,
    } = await supabase
      .from("conversation_participants")
      .select("conversation_id")
      .eq("profile_id", user.id);

    if (participantError) {
      throw new Error(
        `Failed to load user conversations: ${participantError.message}`,
      );
    }

    conversationIds =
      participantRows
        ?.map((row) => row.conversation_id)
        .filter(Boolean) ?? [];

    if (conversationIds.length === 0) {
      return [];
    }
  }

  // Load the conversations first.
  let conversationsQuery = supabase
    .from("conversations")
    .select("id, project_id, created_at")
    .eq("conversation_type", conversationType)
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 100));

  if (!isProjectAdmin) {
    conversationsQuery = conversationsQuery.in(
      "id",
      conversationIds,
    );
  }

  const {
    data: conversations,
    error: conversationsError,
  } = await conversationsQuery;

  if (conversationsError) {
    throw new Error(
      `Failed to load conversations: ${conversationsError.message}`,
    );
  }

  const conversationList = conversations ?? [];

  if (conversationList.length === 0) {
    return [];
  }

  const selectedConversationIds = conversationList.map(
    (conversation) => conversation.id,
  );

  // Load participant and project IDs.
  const {
    data: participants,
    error: participantsError,
  } = await supabase
    .from("conversation_participants")
    .select("conversation_id, profile_id")
    .in("conversation_id", selectedConversationIds);

  if (participantsError) {
    throw new Error(
      `Failed to load participants: ${participantsError.message}`,
    );
  }

  const participantList = participants ?? [];

  const profileIds = [
    ...new Set(
      participantList
        .map((participant) => participant.profile_id)
        .filter(Boolean),
    ),
  ];

  const projectIds = [
    ...new Set(
      conversationList
        .map((conversation) => conversation.project_id)
        .filter(
          (projectId): projectId is string =>
            Boolean(projectId),
        ),
    ),
  ];

  // Fetch chat summaries, profiles and projects in parallel.
  // The RPC returns one row per conversation, not every message.
  const [
    {
      data: chatSummaries,
      error: summariesError,
    },
    {
      data: profiles,
      error: profilesError,
    },
    {
      data: projects,
      error: projectsError,
    },
  ] = await Promise.all([
    supabase.rpc("get_chat_summaries", {
      p_conversation_ids: selectedConversationIds,
    }),

    profileIds.length > 0
      ? supabase
          .from("profiles")
          .select("profile_id, first_name, last_name")
          .in("profile_id", profileIds)
      : Promise.resolve({
          data: [],
          error: null,
        }),

    projectIds.length > 0
      ? supabase
          .from("projects")
          .select("project_id, title")
          .in("project_id", projectIds)
      : Promise.resolve({
          data: [],
          error: null,
        }),
  ]);

  if (summariesError) {
    throw new Error(
      `Failed to load chat summaries: ${summariesError.message}`,
    );
  }

  if (profilesError) {
    throw new Error(
      `Failed to load profiles: ${profilesError.message}`,
    );
  }

  if (projectsError) {
    throw new Error(
      `Failed to load projects: ${projectsError.message}`,
    );
  }

  // Index summaries by conversation ID for constant-time lookup.
  const summariesByConversation = new Map(
    (chatSummaries ?? []).map((summary) => [
      summary.conversation_id,
      summary,
    ]),
  );

  const profilesById = new Map<string, ProfilePreview>();

  for (const profile of profiles ?? []) {
    profilesById.set(profile.profile_id, profile);
  }

  const projectNames = new Map<string, string>();

  for (const project of projects ?? []) {
    projectNames.set(project.project_id, project.title);
  }

  const participantsByConversation = new Map<
    string,
    string[]
  >();

  for (const participant of participantList) {
    const list =
      participantsByConversation.get(
        participant.conversation_id,
      ) ?? [];

    list.push(participant.profile_id);

    participantsByConversation.set(
      participant.conversation_id,
      list,
    );
  }

  // Build the sidebar summaries.
  return conversationList
    .map((conversation) => {
      const conversationParticipants =
        participantsByConversation.get(conversation.id) ?? [];

      const otherParticipantId =
        conversationParticipants.find(
          (profileId) => profileId !== user.id,
        );

      const otherProfile = otherParticipantId
        ? profilesById.get(otherParticipantId)
        : undefined;

      const firstName =
        otherProfile?.first_name?.trim() ?? "";

      const lastName =
        otherProfile?.last_name?.trim() ?? "";

      const otherName =
        `${firstName} ${lastName}`.trim() ||
        "Conversa direta";

      const summary = summariesByConversation.get(
        conversation.id,
      );

      return {
        id: conversation.id,

        profileId:
          conversationType === "direct"
            ? otherParticipantId ?? null
            : null,

        conversationType,

        projectId: conversation.project_id ?? null,

        displayName:
          conversationType === "project"
            ? projectNames.get(conversation.project_id ?? "") ??
              "Projeto sem nome"
            : otherName,

        isOnline: false,

        unreadCount: Number(summary?.unread_count ?? 0),

        lastMessage: summary?.last_message ?? "",

        lastMessageAt:
          summary?.last_message_at ?? conversation.created_at,
      };
    })
    .sort((a, b) => {
      const dateA = a.lastMessageAt
        ? new Date(a.lastMessageAt).getTime()
        : 0;

      const dateB = b.lastMessageAt
        ? new Date(b.lastMessageAt).getTime()
        : 0;

      return dateB - dateA;
    });
}


/**
 * Loads a single conversation summary, including its
 * unread count for the authenticated user.
 */
export async function getConversation(
  conversationId: string,
): Promise<ChatSummary | null> {
  validateId(conversationId, "Conversation ID");

  const { supabase, user } = await getAuthenticatedClient();

  const [
    {
      data: participant,
      error: participantError,
    },
    {
      data: conversation,
      error: conversationError,
    },
  ] = await Promise.all([
    (await supabase)
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("profile_id", user.id)
      .maybeSingle(),

    (await supabase)
      .from("conversations")
      .select("id, project_id, conversation_type, created_at")
      .eq("id", conversationId)
      .maybeSingle(),
  ]);

  if (participantError) {
    throw new Error(
      `Failed to verify conversation access: ${participantError.message}`,
    );
  }

  if (conversationError) {
    throw new Error(
      `Failed to load conversation: ${conversationError.message}`,
    );
  }

  if (!conversation) {
    return null;
  }

  if (!participant) {
    const canAdminRead =
      conversation.conversation_type === "project" &&
      await isAdmin(supabase, user.id);

    if (!canAdminRead) {
      return null;
    }
  }

  const [
    {
      data: participants,
      error: participantsError,
    },
    {
      data: latestMessage,
      error: latestMessageError,
    },
  ] = await Promise.all([
    (await supabase)
      .from("conversation_participants")
      .select("profile_id")
      .eq("conversation_id", conversationId),

    (await supabase)
      .from("messages")
      .select("content, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (participantsError) {
    throw new Error(
      `Failed to load conversation participants: ${participantsError.message}`,
    );
  }

  if (latestMessageError) {
    throw new Error(
      `Failed to load latest conversation message: ${latestMessageError.message}`,
    );
  }

  const participantIds =
    participants?.map((item) => item.profile_id) ?? [];

  const otherParticipantId = participantIds.find(
    (profileId) => profileId !== user.id,
  );

  let displayName = "Conversa direta";
  let isOnline = false;
  let profileId: string | null = null;

  if (conversation.conversation_type === "project") {
    if (conversation.project_id) {
      const {
        data: project,
        error: projectError,
      } = await (await supabase)
        .from("projects")
        .select("project_id, title")
        .eq("project_id", conversation.project_id)
        .maybeSingle();

      if (projectError) {
        throw new Error(
          `Failed to load conversation project: ${projectError.message}`,
        );
      }

      displayName = project?.title ?? "Projeto sem nome";
    } else {
      displayName = "Projeto sem nome";
    }
  } else if (otherParticipantId) {
    const {
      data: profile,
      error: profileError,
    } = await (await supabase)
      .from("profiles")
      .select("profile_id, first_name, last_name")
      .eq("profile_id", otherParticipantId)
      .maybeSingle();

    if (profileError) {
      throw new Error(
        `Failed to load conversation profile: ${profileError.message}`,
      );
    }

    const firstName = profile?.first_name?.trim() ?? "";
    const lastName = profile?.last_name?.trim() ?? "";

    displayName =
      `${firstName} ${lastName}`.trim() || "Conversa direta";

    profileId = profile?.profile_id ?? otherParticipantId;
    isOnline = false;
  }

  const unreadCount = await getConversationUnreadCount(
    supabase,
    conversation.id,
    user.id,
  );

  return {
    id: conversation.id,
    profileId,
    conversationType:
      conversation.conversation_type === "project"
        ? "project"
        : "direct",
    projectId: conversation.project_id ?? null,
    displayName,
    isOnline,
    unreadCount,
    lastMessage: latestMessage?.content ?? "",
    lastMessageAt:
      latestMessage?.created_at ?? conversation.created_at,
  };
}

export interface GetMessagesOptions {
  conversationId: string;
  limit?: number;
  cursor?: string;
}

export async function getMessages(
  options: GetMessagesOptions,
): Promise<MessageView[]> {
  const {
    conversationId,
    limit = 50,
    cursor,
  } = options;

  validateId(conversationId, "Conversation ID");

  const safeLimit = Math.min(
    Math.max(Number(limit) || 50, 1),
    100,
  );

  const { supabase, user } = await getAuthenticatedClient();

  await assertCanReadConversation(
    supabase,
    conversationId,
    user.id,
  );

  let query = (await supabase)
    .from("messages")
    .select("id, content, sender_id, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(safeLimit + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data: messages, error } = await query;

  if (error) {
    console.error("GET MESSAGES SUPABASE ERROR", {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
      conversationId,
    });

    throw new Error(
      `Failed to load messages: ${error.message}`,
    );
  }

  const messageList = messages ?? [];

  const paginatedMessages =
    messageList.length > safeLimit
      ? messageList.slice(0, safeLimit)
      : messageList;

  if (paginatedMessages.length === 0) {
    return [];
  }

  const senderIds = [
    ...new Set(
      paginatedMessages
        .map((message) => message.sender_id)
        .filter(
          (senderId): senderId is string => Boolean(senderId),
        ),
    ),
  ];

  const messageIds = paginatedMessages.map(
    (message) => message.id,
  );

  const [
    { data: profiles, error: profilesError },
    attachmentsByMessage,
  ] = await Promise.all([
    senderIds.length > 0
      ? (await supabase)
        .from("profiles")
        .select("profile_id, first_name, last_name")
        .in("profile_id", senderIds)
      : Promise.resolve({
        data: [],
        error: null,
      }),

    getAttachmentsForMessages(supabase, messageIds),
  ]);

  if (profilesError) {
    throw new Error(
      `Failed to load sender profiles: ${profilesError.message}`,
    );
  }

  const profilesById = new Map<
    string,
    Pick<Profile, "first_name" | "last_name">
  >();

  for (const profile of profiles ?? []) {
    profilesById.set(profile.profile_id, {
      first_name: profile.first_name,
      last_name: profile.last_name,
    });
  }

  return paginatedMessages.reverse().map((message) => {
    const sender = message.sender_id
      ? profilesById.get(message.sender_id)
      : undefined;

    const senderName = sender
      ? `${sender.first_name ?? ""} ${sender.last_name ?? ""
        }`.trim() || "Utilizador desconhecido"
      : "Utilizador desconhecido";

    return {
      id: message.id,
      content: message.content ?? "",
      senderId: message.sender_id ?? "",
      senderName,
      timestamp: message.created_at ?? new Date(0).toISOString(),
      isOwn: message.sender_id === user.id,
      attachments: attachmentsByMessage.get(message.id) ?? [],
    };
  });
}

export async function sendMessage(
  conversationId: string,
  content: string,
): Promise<MessageView> {
  validateId(conversationId, "Conversation ID");

  const trimmedContent = content.trim();

  if (!trimmedContent) {
    throw new Error("Message cannot be empty");
  }

  if (trimmedContent.length > 4000) {
    throw new Error("Message is too long");
  }

  const { supabase, user } = await getAuthenticatedClient();

  await assertParticipant(supabase, conversationId, user.id);

  const {
    data,
    error,
  } = await (await supabase)
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content: trimmedContent,
    })
    .select("id, content, sender_id, created_at")
    .single();

  if (error) {
    throw new Error(`Failed to send message: ${error.message}`);
  }

  if (!data) {
    throw new Error(
      "Message was inserted but no data was returned",
    );
  }

  const {
    data: senderProfile,
    error: senderProfileError,
  } = await (await supabase)
    .from("profiles")
    .select("first_name, last_name")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (senderProfileError) {
    throw new Error(
      `Failed to load sender profile: ${senderProfileError.message}`,
    );
  }

  const senderName =
    `${senderProfile?.first_name ?? ""} ${senderProfile?.last_name ?? ""
      }`.trim() || "Utilizador";

  return {
    id: data.id,
    content: data.content ?? "",
    senderId: data.sender_id ?? user.id,
    senderName,
    timestamp: data.created_at ?? new Date().toISOString(),
    isOwn: true,
  };
}

export async function getMessageRecipients(): Promise<Recipient[]> {
  const { supabase, user } = await getAuthenticatedClient();

  const {
    data,
    error,
  } = await (await supabase)
    .from("profiles")
    .select("profile_id, first_name, last_name, department")
    .neq("profile_id", user.id)
    .order("first_name", { ascending: true });

  if (error) {
    throw new Error(
      `Failed to load message recipients: ${error.message}`,
    );
  }

  return (data ?? []).map((profile) => ({
    profileId: profile.profile_id,
    name:
      `${profile.first_name ?? ""} ${profile.last_name ?? ""
        }`.trim() || "Utilizador",
    department: profile.department ?? null,
    isOnline: false,
  }));
}

function validateAttachments(files: File[]) {
  if (files.length > MAX_ATTACHMENTS) {
    throw new Error("Pode anexar no máximo 5 ficheiros.");
  }

  for (const file of files) {
    if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
      throw new Error(`Formato não permitido: ${file.name}`);
    }

    if (file.size > MAX_ATTACHMENT_SIZE) {
      throw new Error(
        `O ficheiro ${file.name} ultrapassa 10 MB.`,
      );
    }

    if (file.size <= 0) {
      throw new Error(`O ficheiro ${file.name} está vazio.`);
    }
  }
}

function safeFileName(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);
}

async function getAttachmentsForMessages(
  supabase: Awaited<
    ReturnType<typeof getAuthenticatedClient>
  >["supabase"],
  messageIds: string[],
): Promise<Map<string, MessageAttachment[]>> {
  const result = new Map<string, MessageAttachment[]>();

  if (messageIds.length === 0) {
    return result;
  }

  const { data, error } = await (await supabase)
    .from("message_attachments")
    .select(
      "id, message_id, file_name, storage_path, mime_type, file_size",
    )
    .in("message_id", messageIds)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(
      `Failed to load attachments: ${error.message}`,
    );
  }

  const attachments = data ?? [];

  const signedAttachments = await Promise.all(
    attachments.map(async (attachment) => {
      const { data: signed, error: signedError } =
        await (await supabase).storage
          .from("chat-attachments")
          .createSignedUrl(attachment.storage_path, 3600);

      if (signedError || !signed?.signedUrl) {
        console.error("Failed to create attachment URL:", {
          attachmentId: attachment.id,
          error: signedError?.message,
        });

        return null;
      }

      return {
        messageId: attachment.message_id,
        attachment: {
          id: attachment.id,
          fileName: attachment.file_name,
          storagePath: attachment.storage_path,
          mimeType: attachment.mime_type,
          fileSize: Number(attachment.file_size),
          url: signed.signedUrl,
        } satisfies MessageAttachment,
      };
    }),
  );

  for (const item of signedAttachments) {
    if (!item) continue;

    const existing = result.get(item.messageId) ?? [];

    existing.push(item.attachment);

    result.set(item.messageId, existing);
  }

  return result;
}

export async function sendMessageWithAttachments(
  conversationId: string,
  content: string,
  files: File[],
): Promise<MessageView> {
  validateId(conversationId, "Conversation ID");
  validateAttachments(files);

  const trimmedContent = content.trim();

  if (!trimmedContent && files.length === 0) {
    throw new Error(
      "Escreva uma mensagem ou seleccione um ficheiro.",
    );
  }

  if (trimmedContent.length > 4000) {
    throw new Error("A mensagem é demasiado longa.");
  }

  const { supabase, user } = await getAuthenticatedClient();

  await assertParticipant(supabase, conversationId, user.id);

  const {
    data: profile,
    error: profileError,
  } = await (await supabase)
    .from("profiles")
    .select("first_name, last_name")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  const senderName =
    `${profile?.first_name ?? ""} ${profile?.last_name ?? ""
      }`.trim() || "Utilizador";

  const {
    data: message,
    error: messageError,
  } = await (await supabase)
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content: trimmedContent,
    })
    .select("id, content, sender_id, created_at")
    .single();

  if (messageError || !message) {
    throw new Error(
      messageError?.message ??
      "Não foi possível criar a mensagem.",
    );
  }

  const uploadedPaths: string[] = [];

  try {
    for (const file of files) {
      const path = [
        conversationId,
        user.id,
        message.id,
        `${crypto.randomUUID()}-${safeFileName(file.name)}`,
      ].join("/");

      const { error: uploadError } = await (await supabase)
        .storage
        .from("chat-attachments")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          `Falha ao carregar ${file.name}: ${uploadError.message}`,
        );
      }

      uploadedPaths.push(path);

      const { error: attachmentError } = await (await supabase)
        .from("message_attachments")
        .insert({
          message_id: message.id,
          conversation_id: conversationId,
          file_name: file.name,
          storage_path: path,
          mime_type: file.type,
          file_size: file.size,
        });

      if (attachmentError) {
        throw new Error(
          `Falha ao registar ${file.name}: ${attachmentError.message}`,
        );
      }
    }

    const attachmentsMap = await getAttachmentsForMessages(
      supabase,
      [message.id],
    );

    return {
      id: message.id,
      content: message.content ?? "",
      senderId: message.sender_id ?? user.id,
      senderName,
      timestamp: message.created_at ?? new Date().toISOString(),
      isOwn: true,
      attachments: attachmentsMap.get(message.id) ?? [],
    };
  } catch (error) {
    if (uploadedPaths.length > 0) {
      await (await supabase)
        .storage
        .from("chat-attachments")
        .remove(uploadedPaths);
    }

    await (await supabase)
      .from("messages")
      .delete()
      .eq("id", message.id);

    throw error;
  }
}

export async function getMessageById(
  messageId: string,
): Promise<MessageView | null> {
  validateId(messageId, "Message ID");

  const { supabase, user } = await getAuthenticatedClient();

  const {
    data: message,
    error,
  } = await (await supabase)
    .from("messages")
    .select("id, conversation_id, content, sender_id, created_at")
    .eq("id", messageId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load message: ${error.message}`);
  }

  if (!message) {
    return null;
  }

  if (!message.conversation_id) {
    throw new Error(
      "Message does not have a valid conversation.",
    );
  }

  await assertCanReadConversation(
    supabase,
    message.conversation_id,
    user.id,
  );

  const [
    attachmentsByMessage,
    {
      data: profile,
      error: profileError,
    },
  ] = await Promise.all([
    getAttachmentsForMessages(supabase, [message.id]),

    message.sender_id
      ? (await supabase)
        .from("profiles")
        .select("first_name, last_name")
        .eq("profile_id", message.sender_id)
        .maybeSingle()
      : Promise.resolve({
        data: null,
        error: null,
      }),
  ]);

  if (profileError) {
    throw new Error(
      `Failed to load message sender: ${profileError.message}`,
    );
  }

  return {
    id: message.id,
    content: message.content ?? "",
    senderId: message.sender_id ?? "",
    senderName:
      `${profile?.first_name ?? ""} ${profile?.last_name ?? ""
        }`.trim() || "Utilizador",
    timestamp: message.created_at ?? new Date().toISOString(),
    isOwn: message.sender_id === user.id,
    attachments: attachmentsByMessage.get(message.id) ?? [],
  };
}
