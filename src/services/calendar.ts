
import { createClient } from "@/app/lib/supabase/server";
import { formatDate } from "./project_overview";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type EventType =
    | "project"
    | "task"
    | "meeting"
    | "site_visit"
    | "deadline";

export type CalendarEventParticipantIds = {
    /** Team members (profile ids). */
    participant_ids: string[];
    client_ids: string[];
    supplier_ids: string[];
};

export type CalendarEvent = {
    event_id: string;
    title: string;
    description: string | null;
    event_type: EventType;
    start_at: string;
    end_at: string | null;
    all_day: boolean;
    location: string | null;

    project_id: string | null;
    task_id: string | null;
    client_id: string | null;

    created_by: string;
    created_at: string;
    updated_at: string;

    status: "scheduled" | "cancelled";
    cancelled_at: string | null;
    cancelled_by: string | null;
    cancellation_reason: string | null;

    participant_ids?: string[];
    client_ids?: string[];
    supplier_ids?: string[];

    project?: {
        project_id: string;
        title: string;
        start_date: string | null;
        end_date: string | null;
    } | null;

    task?: {
        task_id: string;
        title: string;
        project_id: string | null;
        start_date: string | null;
        due_date: string | null;
    } | null;

    client?: {
        client_id: string;
        name: string | null;
    } | null;

    creator?: {
        profile_id: string;
        first_name: string;
        last_name: string;
    } | null;
};

export type CreateCalendarEventInput = {
    title: string;
    description?: string | null;
    event_type: EventType;
    start_at: string;
    end_at?: string | null;
    all_day?: boolean;
    location?: string | null;
    project_id?: string | null;
    task_id?: string | null;
    client_id?: string | null;
};

export type UpdateCalendarEventInput =
    Partial<CreateCalendarEventInput>;

export type CalendarParticipant = {
    profile_id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const EVENT_COLUMNS = `
    event_id,
    title,
    description,
    event_type,
    start_at,
    end_at,
    all_day,
    location,
    project_id,
    task_id,
    client_id,
    created_by,
    created_at,
    updated_at,
    status,
    cancelled_at,
    cancelled_by,
    cancellation_reason
`;

type SupabaseServerClient = Awaited<
    ReturnType<typeof createClient>
>;

function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    if (typeof error === "object" && error !== null) {
        const value = error as Record<string, unknown>;

        return (
            String(value.message ?? "") ||
            String(value.details ?? "") ||
            String(value.hint ?? "") ||
            String(value.code ?? "") ||
            JSON.stringify(value)
        );
    }

    return String(error);
}

function uniqueIds(
    values: (string | null | undefined)[],
): string[] {
    return [
        ...new Set(
            values.filter(
                (value): value is string =>
                    typeof value === "string" && value.length > 0,
            ),
        ),
    ];
}

async function getSupabase(): Promise<SupabaseServerClient> {
    return createClient();
}

function isValidTimestamp(value: string): boolean {
    if (!value || typeof value !== "string") {
        return false;
    }

    return Number.isFinite(new Date(value).getTime());
}

/**
 * Validate event dates consistently across create and update.
 *
 * An event may have no end date, but when an end date exists,
 * it must be strictly later than the start date.
 */
function validateEventDates(
    startAt: string,
    endAt: string | null,
): void {
    if (!isValidTimestamp(startAt)) {
        throw new Error("A data de início do evento é inválida.");
    }

    if (endAt === null) {
        return;
    }

    if (!isValidTimestamp(endAt)) {
        throw new Error("A data de fim do evento é inválida.");
    }

    if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
        throw new Error(
            "A data de fim deve ser posterior à data de início.",
        );
    }
}

/**
 * Get the currently authenticated profile id.
 */
async function getCurrentProfileId(): Promise<string> {
    const supabase = await getSupabase();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
        throw new Error(
            `Erro ao obter utilizador autenticado: ${authError.message}`,
        );
    }

    if (!user) {
        throw new Error("Utilizador não autenticado.");
    }

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("profile_id")
        .eq("profile_id", user.id)
        .maybeSingle();

    if (profileError) {
        throw new Error(
            `Erro ao obter perfil: ${profileError.message}`,
        );
    }

    if (!profile) {
        throw new Error("Perfil do utilizador não encontrado.");
    }

    return profile.profile_id;
}

/**
 * Get the current user's calendar access level.
 */
async function getCurrentCalendarAccess(
    supabase: SupabaseServerClient,
) {
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        throw new Error("Utilizador não autenticado.");
    }

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("profile_id, role_id")
        .eq("profile_id", user.id)
        .maybeSingle();

    if (profileError) {
        throw new Error(
            `Erro ao validar perfil: ${profileError.message}`,
        );
    }

    if (!profile) {
        throw new Error(
            "Não foi possível validar o perfil do utilizador.",
        );
    }

    return {
        profileId: profile.profile_id,
        isAdmin: profile.role_id === 1,
    };
}

/**
 * Get project memberships for a profile.
 */
async function getMemberProjectIds(
    supabase: SupabaseServerClient,
    profileId: string,
): Promise<string[]> {
    const { data, error } = await supabase
        .from("project_members")
        .select("project_id")
        .eq("profile_id", profileId);

    if (error) {
        throw new Error(
            `Erro ao carregar projectos atribuídos: ${error.message}`,
        );
    }

    return uniqueIds(
        (data ?? []).map((item) => item.project_id),
    );
}

/* -------------------------------------------------------------------------- */
/* Read                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Get calendar events visible to the current user.
 *
 * The main calendar_events query is separated from relationship queries
 * so a relationship lookup problem does not break the main event query.
 */
export async function getCalendarEvents(options?: {
    startAt?: string;
    endAt?: string;
    eventType?: EventType;
    projectId?: string;
}): Promise<CalendarEvent[]> {
    const supabase = await getSupabase();

    const { profileId, isAdmin } =
        await getCurrentCalendarAccess(supabase);

    let participantEventIds: string[] = [];
    let memberProjectIds: string[] = [];

    if (!isAdmin) {
        const [participationsResult, membershipsResult] =
            await Promise.all([
                supabase
                    .from("calendar_event_participants")
                    .select("event_id")
                    .eq("profile_id", profileId),

                supabase
                    .from("project_members")
                    .select("project_id")
                    .eq("profile_id", profileId),
            ]);

        if (participationsResult.error) {
            throw new Error(
                `Erro ao carregar participações: ${participationsResult.error.message}`,
            );
        }

        if (membershipsResult.error) {
            throw new Error(
                `Erro ao carregar projectos atribuídos: ${membershipsResult.error.message}`,
            );
        }

        participantEventIds = uniqueIds(
            (participationsResult.data ?? []).map(
                (item) => item.event_id,
            ),
        );

        memberProjectIds = uniqueIds(
            (membershipsResult.data ?? []).map(
                (item) => item.project_id,
            ),
        );
    }

    try {
        let query = supabase
            .from("calendar_events")
            .select(EVENT_COLUMNS)
            .order("start_at", { ascending: true });

        /**
         * Date overlap filtering.
         *
         * An event overlaps the selected period when:
         * - It starts before or on the period's end.
         * - It ends after or on the period's start.
         *
         * Events without an end date are treated as single-date events.
         */

        if (options?.endAt) {
            query = query.lte("start_at", options.endAt);
        }

        if (options?.startAt) {
            query = query.or(
                [
                    `end_at.gte.${options.startAt}`,
                    `and(end_at.is.null,start_at.gte.${options.startAt})`,
                ].join(","),
            );
        }

        if (options?.eventType) {
            query = query.eq("event_type", options.eventType);
        }

        if (options?.projectId) {
            query = query.eq("project_id", options.projectId);
        }

        /**
         * Non-admin visibility:
         *
         * 1. Events created by the current user.
         * 2. Events where the current user is a team participant.
         * 3. Events associated with projects where the user is a member.
         */
        if (!isAdmin) {
            const conditions = [
                `created_by.eq.${profileId}`,
            ];

            if (participantEventIds.length > 0) {
                conditions.push(
                    `event_id.in.(${participantEventIds.join(",")})`,
                );
            }

            if (memberProjectIds.length > 0) {
                conditions.push(
                    `project_id.in.(${memberProjectIds.join(",")})`,
                );
            }

            query = query.or(conditions.join(","));
        }

        const { data: events, error } = await query;

        if (error) {
            console.error("getCalendarEvents database error:", {
                message: error.message,
                details: error.details,
                hint: error.hint,
                code: error.code,
            });

            throw new Error(
                `Erro ao carregar eventos do calendário: ${error.message}`,
            );
        }

        if (!events?.length) {
            return [];
        }

        const projectIds = uniqueIds(
            events.map((event) => event.project_id),
        );

        const taskIds = uniqueIds(
            events.map((event) => event.task_id),
        );

        const clientIds = uniqueIds(
            events.map((event) => event.client_id),
        );

        const creatorIds = uniqueIds(
            events.map((event) => event.created_by),
        );

        const eventIds = events.map((event) => event.event_id);

        const [
            projectsResult,
            tasksResult,
            clientsResult,
            profilesResult,
            participantsResult,
        ] = await Promise.all([
            projectIds.length > 0
                ? supabase
                    .from("projects")
                    .select(`
                        project_id,
                        title,
                        start_date,
                        end_date
                    `)
                    .in("project_id", projectIds)
                : Promise.resolve({ data: [], error: null }),

            taskIds.length > 0
                ? supabase
                    .from("tasks")
                    .select(`
            task_id,
            project_id,
            title,
            start_date,
            due_date
        `)
                    .in("task_id", taskIds)
                : Promise.resolve({ data: [], error: null }),

            clientIds.length > 0
                ? supabase
                    .from("clients")
                    .select("client_id, name")
                    .in("client_id", clientIds)
                : Promise.resolve({ data: [], error: null }),

            creatorIds.length > 0
                ? supabase
                    .from("profiles")
                    .select("profile_id, first_name, last_name")
                    .in("profile_id", creatorIds)
                : Promise.resolve({ data: [], error: null }),

            supabase
                .from("calendar_event_participants")
                .select("event_id, profile_id, client_id, supplier_id")
                .in("event_id", eventIds),
        ]);

        if (projectsResult.error) {
            console.error(
                "Calendar projects error:",
                projectsResult.error,
            );
        }

        if (tasksResult.error) {
            console.error(
                "Calendar tasks error:",
                tasksResult.error,
            );
        }

        if (clientsResult.error) {
            console.error(
                "Calendar clients error:",
                clientsResult.error,
            );
        }

        if (profilesResult.error) {
            console.error(
                "Calendar profiles error:",
                profilesResult.error,
            );
        }

        if (participantsResult.error) {
            console.error(
                "Calendar participants error:",
                participantsResult.error,
            );
        }

        const projectMap = new Map(
            (projectsResult.data ?? []).map((project) => [
                project.project_id,
                project,
            ]),
        );

        const taskMap = new Map(
            (tasksResult.data ?? []).map((task) => [
                task.task_id,
                task,
            ]),
        );

        const clientMap = new Map(
            (clientsResult.data ?? []).map((client) => [
                client.client_id,
                client,
            ]),
        );

        const profileMap = new Map(
            (profilesResult.data ?? []).map((profile) => [
                profile.profile_id,
                profile,
            ]),
        );

        const participantsByEvent = new Map<
            string,
            CalendarEventParticipantIds
        >();

        for (const row of participantsResult.data ?? []) {
            const entry = participantsByEvent.get(row.event_id) ?? {
                participant_ids: [],
                client_ids: [],
                supplier_ids: [],
            };

            if (row.profile_id) {
                entry.participant_ids.push(row.profile_id);
            }

            if (row.client_id) {
                entry.client_ids.push(row.client_id);
            }

            if (row.supplier_id) {
                entry.supplier_ids.push(row.supplier_id);
            }

            participantsByEvent.set(row.event_id, entry);
        }

        return events.map((event): CalendarEvent => {
            const participants = participantsByEvent.get(
                event.event_id,
            );

            return {
                ...event,

                event_type: event.event_type as EventType,
                status: event.status as CalendarEvent["status"],

                project: event.project_id
                    ? projectMap.get(event.project_id) ?? null
                    : null,

                task: event.task_id
                    ? taskMap.get(event.task_id) ?? null
                    : null,

                client: event.client_id
                    ? clientMap.get(event.client_id) ?? null
                    : null,

                creator: event.created_by
                    ? profileMap.get(event.created_by) ?? null
                    : null,

                participant_ids:
                    participants?.participant_ids ?? [],

                client_ids:
                    participants?.client_ids ?? [],

                supplier_ids:
                    participants?.supplier_ids ?? [],
            };
        });
    } catch (error) {
        console.error(
            "getCalendarEvents error:",
            getErrorMessage(error),
        );

        throw error instanceof Error
            ? error
            : new Error(
                "Erro ao carregar eventos do calendário.",
            );
    }
}

/**
 * Get a single calendar event.
 *
 * Non-admin users can access an event when they created it,
 * participate in it, or belong to its associated project.
 */
export async function getCalendarEvent(
    eventId: string,
): Promise<CalendarEvent | null> {
    const supabase = await getSupabase();

    const { profileId, isAdmin } =
        await getCurrentCalendarAccess(supabase);

    const { data: event, error } = await supabase
        .from("calendar_events")
        .select(EVENT_COLUMNS)
        .eq("event_id", eventId)
        .maybeSingle();

    if (error) {
        console.error("getCalendarEvent error:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
        });

        throw new Error(
            `Erro ao carregar evento: ${error.message}`,
        );
    }

    if (!event) {
        return null;
    }

    if (!isAdmin && event.created_by !== profileId) {
        const checks: PromiseLike<unknown>[] = [];

        checks.push(
            supabase
                .from("calendar_event_participants")
                .select("event_id")
                .eq("event_id", eventId)
                .eq("profile_id", profileId)
                .maybeSingle(),
        );

        if (event.project_id) {
            checks.push(
                supabase
                    .from("project_members")
                    .select("project_id")
                    .eq("project_id", event.project_id)
                    .eq("profile_id", profileId)
                    .maybeSingle(),
            );
        }

        const results = await Promise.all(checks);

        for (const result of results) {
            const typedResult = result as {
                data: unknown;
                error: { message: string } | null;
            };

            if (typedResult.error) {
                throw new Error(
                    `Erro ao validar acesso ao evento: ${typedResult.error.message}`,
                );
            }
        }

        const hasAccess = results.some((result) => {
            const typedResult = result as {
                data: unknown;
                error: { message: string } | null;
            };

            return Boolean(typedResult.data);
        });

        if (!hasAccess) {
            return null;
        }
    }

    return {
        ...event,
        event_type: event.event_type as EventType,
        status: event.status as CalendarEvent["status"],
    };
}

/* -------------------------------------------------------------------------- */
/* Create / update / delete                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Create a calendar event.
 *
 * Participants are saved by the server action, not here.
 */
export async function createCalendarEvent(
    input: CreateCalendarEventInput,
) {
    const supabase = await getSupabase();

    if (!input.title?.trim()) {
        throw new Error("O título do evento é obrigatório.");
    }

    validateEventDates(
        input.start_at,
        input.end_at ?? null,
    );

    const profileId = await getCurrentProfileId();

    const { data, error } = await supabase
        .from("calendar_events")
        .insert({
            title: input.title.trim(),
            description: input.description?.trim() || null,
            event_type: input.event_type,
            start_at: input.start_at,
            end_at: input.end_at ?? null,
            all_day: input.all_day ?? false,
            location: input.location?.trim() || null,
            project_id: input.project_id ?? null,
            task_id: input.task_id ?? null,
            client_id: input.client_id ?? null,
            created_by: profileId,
        })
        .select(EVENT_COLUMNS)
        .single();

    if (error) {
        console.error("createCalendarEvent error:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
        });

        throw new Error(
            `Erro ao criar evento: ${error.message}`,
        );
    }

    return data;
}

/**
 * Update a calendar event.
 *
 * Participants are synchronized by the server action, not here.
 */
export async function updateCalendarEvent(
    eventId: string,
    input: UpdateCalendarEventInput,
) {
    const supabase = await getSupabase();

    // Read the existing dates so partial updates can be validated
    // against the complete resulting event.
    const { data: existingEvent, error: existingError } = await supabase
        .from("calendar_events")
        .select("start_at, end_at")
        .eq("event_id", eventId)
        .maybeSingle();

    if (existingError) {
        throw new Error(
            `Erro ao obter evento para actualização: ${existingError.message}`,
        );
    }

    if (!existingEvent) {
        throw new Error("O evento que pretende actualizar não existe.");
    }

    const resultingStartAt =
        input.start_at ?? existingEvent.start_at;

    const resultingEndAt =
        input.end_at !== undefined
            ? input.end_at
            : existingEvent.end_at;

    validateEventDates(
        resultingStartAt,
        resultingEndAt,
    );

    const updateData: Partial<CreateCalendarEventInput> & {
        updated_at?: string;
    } = {};

    if (input.title !== undefined) {
        if (!input.title.trim()) {
            throw new Error("O título do evento é obrigatório.");
        }

        updateData.title = input.title.trim();
    }

    if (input.description !== undefined) {
        updateData.description =
            input.description?.trim() || null;
    }

    if (input.event_type !== undefined) {
        updateData.event_type = input.event_type;
    }

    if (input.start_at !== undefined) {
        updateData.start_at = input.start_at;
    }

    if (input.end_at !== undefined) {
        updateData.end_at = input.end_at;
    }

    if (input.all_day !== undefined) {
        updateData.all_day = input.all_day;
    }

    if (input.location !== undefined) {
        updateData.location =
            input.location?.trim() || null;
    }

    if (input.project_id !== undefined) {
        updateData.project_id = input.project_id;
    }

    if (input.task_id !== undefined) {
        updateData.task_id = input.task_id;
    }

    if (input.client_id !== undefined) {
        updateData.client_id = input.client_id;
    }

    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
        .from("calendar_events")
        .update(updateData)
        .eq("event_id", eventId)
        .select(EVENT_COLUMNS)
        .single();

    if (error) {
        console.error("updateCalendarEvent error:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
        });

        throw new Error(
            `Erro ao actualizar evento: ${error.message}`,
        );
    }

    return data;
}

/**
 * Delete a calendar event.
 */
export async function deleteCalendarEvent(eventId: string) {
    const supabase = await getSupabase();

    const { error } = await supabase
        .from("calendar_events")
        .delete()
        .eq("event_id", eventId);

    if (error) {
        console.error("deleteCalendarEvent error:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
        });

        throw new Error(
            `Erro ao eliminar evento: ${error.message}`,
        );
    }

    return { success: true };
}

/* -------------------------------------------------------------------------- */
/* Participants                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Team members that can be invited to events.
 */
export async function getCalendarParticipants(): Promise<
    CalendarParticipant[]
> {
    const supabase = await getSupabase();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        throw new Error(
            "Sessão inválida. Inicie sessão novamente.",
        );
    }

    const { data, error } = await supabase
        .from("profiles")
        .select("profile_id, first_name, last_name, email")
        .order("first_name", { ascending: true });

    if (error) {
        console.error("getCalendarParticipants:", error);

        throw new Error(
            "Não foi possível carregar os membros da equipa.",
        );
    }

    return (data ?? []) as CalendarParticipant[];
}

/**
 * Team, client and supplier participants of one event.
 */
export async function getCalendarEventParticipants(
    eventId: string,
): Promise<CalendarEventParticipantIds> {
    const supabase = await getSupabase();

    const { data, error } = await supabase
        .from("calendar_event_participants")
        .select("profile_id, client_id, supplier_id")
        .eq("event_id", eventId);

    if (error) {
        console.error(
            "Erro ao carregar participantes do evento:",
            error,
        );

        throw new Error(
            "Não foi possível carregar os participantes do evento.",
        );
    }

    const rows = data ?? [];

    return {
        participant_ids: uniqueIds(
            rows.map((row) => row.profile_id),
        ),
        client_ids: uniqueIds(
            rows.map((row) => row.client_id),
        ),
        supplier_ids: uniqueIds(
            rows.map((row) => row.supplier_id),
        ),
    };
}

/**
 * Team member ids only.
 * Kept for compatibility with existing imports.
 */
export async function getCalendarEventParticipantIds(
    eventId: string,
): Promise<string[]> {
    const participants =
        await getCalendarEventParticipants(eventId);

    return participants.participant_ids;
}

/* -------------------------------------------------------------------------- */
/* Project / task / submission ranges                                         */
/* -------------------------------------------------------------------------- */

export type CalendarRangeSource =
    | "project"
    | "task"
    | "submission";

export type CalendarRangeRecord = {
    id: string;
    title: string;
    type: CalendarRangeSource;
    source: CalendarRangeSource;
    sourceId: string;
    startDate: string;
    endDate: string;
    projectId?: string;
    description?: string;
};

/**
 * Get project, task and submission date ranges for the calendar.
 *
 * Admins can see all records returned by RLS.
 * Other users only receive records associated with their project memberships.
 *
 * Database RLS must still enforce the same access restrictions.
 */
export async function getCalendarRangeEvents(): Promise<
    CalendarRangeRecord[]
> {
    const supabase = await getSupabase();

    const { profileId, isAdmin } =
        await getCurrentCalendarAccess(supabase);

    let memberProjectIds: string[] = [];

    if (!isAdmin) {
        memberProjectIds = await getMemberProjectIds(
            supabase,
            profileId,
        );
    }

    const projectsQuery = supabase
        .from("projects")
        .select(`
            project_id,
            title,
            start_date,
            end_date
        `)
        .or("start_date.not.is.null,end_date.not.is.null")
        .order("start_date", { ascending: true });

    /**
     * Do not restrict tasks to project memberships.
     *
     * Personal tasks have project_id = null and must also be
     * available to their authorized owners/assignees.
     *
     * Supabase RLS must enforce which tasks the current user
     * is allowed to read.
     */
    const tasksQuery = supabase
        .from("tasks")
        .select(`
            task_id,
            project_id,
            title,
            description,
            start_date,
            due_date
        `)
        .or("start_date.not.is.null,due_date.not.is.null")
        .order("start_date", { ascending: true });

    const submissionsQuery = supabase
        .from("submissions")
        .select(`
            submission_id,
            project_id,
            title,
            description,
            status,
            type,
            submitted_at,
            due_date
        `)
        .order("submitted_at", { ascending: true });

    /**
     * Projects and submissions remain restricted to project
     * memberships for non-admin users.
     *
     * Tasks are intentionally handled separately because they
     * can be personal or project-related.
     */
    const visibleProjectsQuery =
        !isAdmin && memberProjectIds.length > 0
            ? projectsQuery.in("project_id", memberProjectIds)
            : isAdmin
                ? projectsQuery
                : null;

    const visibleSubmissionsQuery =
        !isAdmin && memberProjectIds.length > 0
            ? submissionsQuery.in("project_id", memberProjectIds)
            : isAdmin
                ? submissionsQuery
                : null;

    const [
        projectsResult,
        tasksResult,
        submissionsResult,
    ] = await Promise.all([
        visibleProjectsQuery
            ? visibleProjectsQuery
            : Promise.resolve({ data: [], error: null }),

        tasksQuery,

        visibleSubmissionsQuery
            ? visibleSubmissionsQuery
            : Promise.resolve({ data: [], error: null }),
    ]);

    if (projectsResult.error) {
        throw new Error(
            `Erro ao carregar projectos para o calendário: ${projectsResult.error.message}`,
        );
    }

    if (tasksResult.error) {
        throw new Error(
            `Erro ao carregar tarefas para o calendário: ${tasksResult.error.message}`,
        );
    }

    if (submissionsResult.error) {
        throw new Error(
            `Erro ao carregar submissões para o calendário: ${submissionsResult.error.message}`,
        );
    }

    const projects: CalendarRangeRecord[] = (
        projectsResult.data ?? []
    )
        .filter(
            (project) =>
                Boolean(project.start_date || project.end_date),
        )
        .map((project) => {
            const startDate =
                project.start_date ?? project.end_date!;

            const endDate =
                project.end_date ?? project.start_date!;

            return {
                id: `project-${project.project_id}`,
                title: project.title,
                type: "project",
                source: "project",
                sourceId: project.project_id,
                startDate,
                endDate,
                projectId: project.project_id,
            };
        });

    const tasks: CalendarRangeRecord[] = (
        tasksResult.data ?? []
    )
        .map((task): CalendarRangeRecord | null => {
            const startDate =
                task.start_date ?? task.due_date;

            const endDate =
                task.due_date ?? task.start_date;

            if (!startDate || !endDate) {
                return null;
            }

            return {
                id: `task-${task.task_id}`,
                title: task.title,
                type: "task",
                source: "task",
                sourceId: task.task_id,
                startDate,
                endDate,
                projectId: task.project_id ?? undefined,
                description: task.description ?? undefined,
            };
        })
        .filter(
            (task): task is CalendarRangeRecord =>
                task !== null,
        );

    const submissions: CalendarRangeRecord[] = (
        submissionsResult.data ?? []
    )
        .map((submission): CalendarRangeRecord | null => {
            const startDate = submission.submitted_at
                ? formatDate(submission.submitted_at)
                : submission.due_date;

            if (!startDate) {
                return null;
            }

            const endDate =
                submission.due_date ?? startDate;

            return {
                id: `submission-${submission.submission_id}`,
                title: submission.title,
                type: "submission",
                source: "submission",
                sourceId: submission.submission_id,
                startDate,
                endDate,
                projectId: submission.project_id,
                description:
                    submission.description ?? undefined,
            };
        })
        .filter(
            (submission): submission is CalendarRangeRecord =>
                submission !== null,
        );

    return [
        ...projects,
        ...tasks,
        ...submissions,
    ];
}
