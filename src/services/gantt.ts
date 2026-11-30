
import "server-only";

import type { WorkStatus, GanttStage, GanttDeliverable, GanttData, GanttPhase } from "@/app/components/gant_chart/types";
import { createClient } from "@/app/lib/supabase/server";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const TIME_ZONE = "Africa/Luanda";

const WORK_STATUSES: readonly WorkStatus[] = [
    "not_started",
    "in_progress",
    "completed",
    "on_hold",
    "cancelled",
];

/* -------------------------------------------------------------------------- */
/* Normalizers                                                                */
/* -------------------------------------------------------------------------- */

function toWorkStatus(
    value: string | null | undefined,
): WorkStatus {
    if (
        value === "not_started" ||
        value === "in_progress" ||
        value === "completed" ||
        value === "on_hold" ||
        value === "cancelled"
    ) {
        return value;
    }

    return "not_started";
}

function toNumberOrNull(
    value: number | string | null | undefined,
): number | null {
    if (value === null || value === undefined) {
        return null;
    }

    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : null;
}

/* -------------------------------------------------------------------------- */
/* Date helpers                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Converts a Postgres date or timestamptz into YYYY-MM-DD.
 *
 * Date columns are returned unchanged.
 * Timestamps are interpreted in Africa/Luanda.
 */
export function toLocalDateString(
    value: string | null | undefined,
): string | null {
    if (!value) {
        return null;
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value]),
    );

    return `${values.year}-${values.month}-${values.day}`;
}

/* -------------------------------------------------------------------------- */
/* Select                                                                     */
/* -------------------------------------------------------------------------- */

const PHASES_WITH_ITEMS_SELECT = `
    phase_id,
    name,
    status,
    progress,
    planned_start,
    planned_end,
    actual_start,
    actual_end,
    sort_order,
    phase_stages (
        stage_id,
        name,
        status,
        progress,
        planned_start,
        planned_end,
        actual_start,
        actual_end,
        sort_order
    ),
    deliverables (
        id,
        title,
        status,
        progress,
        start_date,
        due_date,
        sort_order
    )
` as const;

/* -------------------------------------------------------------------------- */
/* Mappers                                                                    */
/* -------------------------------------------------------------------------- */

type PhaseQueryRow = {
    phase_id: string;
    name: string;
    status: string | null;
    progress: number | null;
    planned_start: string | null;
    planned_end: string | null;
    actual_start: string | null;
    actual_end: string | null;
    sort_order: number | null;
    phase_stages: {
        stage_id: string;
        name: string;
        status: string | null;
        progress: number | null;
        planned_start: string | null;
        planned_end: string | null;
        actual_start: string | null;
        actual_end: string | null;
        sort_order: number | null;
    }[];
    deliverables: {
        id: string;
        title: string;
        status: string | null;
        progress: number | null;
        start_date: string | null;
        due_date: string | null;
        sort_order: number | null;
    }[];
};

function mapPhase(row: PhaseQueryRow): GanttPhase {
    return {
        id: row.phase_id,
        name: row.name,
        status: toWorkStatus(row.status),
        progress: toNumberOrNull(row.progress),
        plannedStart: toLocalDateString(row.planned_start),
        plannedEnd: toLocalDateString(row.planned_end),
        actualStart: toLocalDateString(row.actual_start),
        actualEnd: toLocalDateString(row.actual_end),
        sortOrder: toNumberOrNull(row.sort_order),
    };
}

function mapStage(
    row: PhaseQueryRow["phase_stages"][number],
    phaseId: string,
): GanttStage {
    return {
        id: row.stage_id,
        phaseId,
        name: row.name,
        status: toWorkStatus(row.status),
        progress: toNumberOrNull(row.progress),
        plannedStart: toLocalDateString(row.planned_start),
        plannedEnd: toLocalDateString(row.planned_end),
        actualStart: toLocalDateString(row.actual_start),
        actualEnd: toLocalDateString(row.actual_end),
        sortOrder: toNumberOrNull(row.sort_order),
    };
}

function mapDeliverable(
    row: PhaseQueryRow["deliverables"][number],
    phaseId: string,
): GanttDeliverable {
    return {
        id: row.id,
        phaseId,
        name: row.title,
        status: toWorkStatus(row.status),
        progress: toNumberOrNull(row.progress) ?? 0,
        startDate: toLocalDateString(row.start_date),
        dueDate: toLocalDateString(row.due_date),
        sortOrder: toNumberOrNull(row.sort_order),
    };
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Loads all phases, stages and deliverables for a project.
 */
export async function getProjectGanttData(
    projectId: string,
): Promise<GanttData> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("project_phases")
        .select(PHASES_WITH_ITEMS_SELECT)
        .eq("project_id", projectId)
        .order("sort_order", {
            ascending: true,
            nullsFirst: false,
        });

    if (error) {
        throw new Error(
            `Não foi possível carregar o cronograma: ${error.message}`,
        );
    }

    // Temporary structural type until the generated database
    // relationship types are confirmed.
    const rows: PhaseQueryRow[] = data ?? [];

    const phases: GanttPhase[] = [];
    const stages: GanttStage[] = [];
    const deliverables: GanttDeliverable[] = [];

    for (const row of rows) {
        phases.push(mapPhase(row));

        for (const stage of row.phase_stages ?? []) {
            stages.push(mapStage(stage, row.phase_id));
        }

        for (const deliverable of row.deliverables ?? []) {
            deliverables.push(
                mapDeliverable(deliverable, row.phase_id),
            );
        }
    }

    return {
        phases,
        Stages: stages,
        deliverables,
    };
}
