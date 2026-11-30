
import { notFound } from "next/navigation";

import EditProjectForm from "./edit_page";

import { updateProjectDetails } from "@/services/project_dashboard";
import {
    getProjectById,
    getProjectClient,
} from "@/services/projects";

import type { ProjectPayload } from "@/app/management/projects/types";

const PROJECT_TYPES = [
    "Residencial",
    "Comercial",
    "Industrial",
    "Institucional",
    "Uso misto",
    "Reabilitação",
    "Design de interiores",
    "Paisagismo",
    "Outro",
] as const;

const PROJECT_STATUSES = [
    "Em observação",
    "Em curso",
    "Concluído",
    "Em pausa",
] as const;

const PROJECT_URGENCIES = [
    "Low",
    "Medium",
    "High",
    "Critical",
] as const;

function normalizeValue<T extends string>(
    value: string | null | undefined,
    validValues: readonly T[],
): T | null {
    if (
        value &&
        (validValues as readonly string[]).includes(value)
    ) {
        return value as T;
    }

    return null;
}

function normalizeProjectType(
    value: string | null | undefined,
): ProjectPayload["type"] {
    return normalizeValue(value, PROJECT_TYPES);
}

function normalizeProjectStatus(
    value: string | null | undefined,
): ProjectPayload["status"] {
    return (
        normalizeValue(value, PROJECT_STATUSES) ??
        "Em observação"
    );
}

function normalizeProjectUrgency(
    value: string | null | undefined,
): ProjectPayload["urgency"] {
    return (
        normalizeValue(value, PROJECT_URGENCIES) ??
        "Medium"
    );
}

export default async function EditPage({
    params,
}: {
    params: Promise<{ projectId: string }>;
}) {
    const { projectId } = await params;

    const project = await getProjectById(projectId);

    if (!project) {
        notFound();
    }

    const clients = await getProjectClient(projectId);

    const initialValues: Partial<ProjectPayload> = {
        project_code: project.project_code ?? "",
        title: project.title ?? "",
        description: project.description ?? "",

        type: normalizeProjectType(project.type),
        status: normalizeProjectStatus(project.status),
        urgency: normalizeProjectUrgency(project.urgency),

        client_id: project.client_id ?? "",

        country: project.country ?? "Angola",
        province: project.province ?? "",
        municipality: project.municipality ?? "",
        city: project.city ?? "",
        address_line_1: project.address_line_1 ?? "",
        address_line_2: project.address_line_2 ?? "",

        latitude: project.latitude ?? null,
        longitude: project.longitude ?? null,

        budget: project.budget ?? null,
        estimated_cost: project.estimated_cost ?? null,

        start_date: project.start_date ?? "",
        end_date: project.end_date ?? "",
        actual_start_date: project.actual_start_date ?? "",
        actual_end_date: project.actual_end_date ?? "",

        contract_number: project.contract_number ?? "",
        external_reference: project.external_reference ?? "",
        completion_percentage: project.completion_percentage ?? 0,

        image: project.image ?? null,
    };

    return (
        <EditProjectForm
            projectId={projectId}
            projectCode={project.project_code ?? ""}
            initialValues={initialValues}
            clients={clients}
            onSave={updateProjectDetails.bind(null, projectId)}
            backHref={`/management/projects/${projectId}`}
        />
    );
}
