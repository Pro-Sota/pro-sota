import type { Database } from "@/app/lib/supabase/models";

export type ProjectInsert =
  Database["public"]["Tables"]["projects"]["Insert"];

export type TeamMember =
  Database["public"]["Tables"]["profiles"]["Row"];

export type SelectableTeamMember = TeamMember & {
  isCustom?: boolean;
};

export const PROJECT_SPECIALITIES = [
  { value: "ARQ", label: "Arquitectura" },
  { value: "ENG", label: "Engenharia" },
  { value: "CON", label: "Construção" },
  { value: "FIS", label: "Fiscalização" },
  { value: "CNS", label: "Consultoria" },
] as const;

export type ProjectSpeciality =
  (typeof PROJECT_SPECIALITIES)[number]["value"];

export type ProjectFormState = Omit<
  ProjectInsert,
  | "project_code"
  | "created_by"
  | "created_at"
  | "updated_at"
> & {
  teamMembers: SelectableTeamMember[];
  specialities: ProjectSpeciality[];
};

export interface DurationInfo {
  invalid: boolean;
  totalDays?: number;
  label?: string;
}

export interface FormError {
  field: string;
  message: string;
}

export const INITIAL_PROJECT: ProjectFormState = {
  budget: null,
  description: "",
  end_date: null,
  estimated_cost: null,
  start_date: null,
  title: "",
  type: null,
  urgency: null,
  address_line_1: null,
  address_line_2: null,
  province: null,
  city: null,
  country: "Angola",
  latitude: null,
  longitude: null,
  municipality: "",
  client_id: null,
  teamMembers: [],
  specialities: [],
  status: "Em observação",
  project_category: "Architecture",
  contract_number: null,
  external_reference: null,
  actual_start_date: null,
  actual_end_date: null,
  completion_percentage: 0,
  archived_at: null,
  image: null,
};

export const REQUIRED_FOR_PROGRESS = [
  "title",
  "type",
  "municipality",
  "address_line_1",
  "start_date",
  "end_date",
  "specialities",
] as const;

export const PROJECT_TYPES = [
  "Residencial",
  "Comercial",
  "Industrial",
  "Interior Design",
  "Planeamento Urbano",
  "Renovação",
] as const;

export const DESCRIPTION_MAX = 500;

export const INPUT_STYLE =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1B3A5C] focus:ring-2 focus:ring-[#1B3A5C]/10";

export const BREADCRUMB_ITEMS = [
  { label: "Dashboard", href: "/management" },
  { label: "Projectos", href: "/management/projects" },
  { label: "Novo Projecto" },
];