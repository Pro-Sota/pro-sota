
import type { EventType } from "./types";

export const eventStyles: Record<
  EventType,
  {
    label: string;
    className: string;
  }
> = {
  project: {
    label: "Projecto",
    className: "border-[#002950]/15 bg-[#002950]/[0.06] text-[#002950]",
  },

  task: {
    label: "Tarefa",
    className: "border-[#BD9655]/25 bg-[#BD9655]/[0.10] text-[#78551F]",
  },

  meeting: {
    label: "Reunião",
    className: "border-purple-100 bg-purple-50 text-purple-700",
  },

  site_visit: {
    label: "Visita à obra",
    className: "border-emerald-100 bg-emerald-50 text-emerald-700",
  },

  deadline: {
    label: "Prazo",
    className: "border-red-100 bg-red-50 text-red-700",
  },

  submission: {
    label: "Submissão",
    className: "border-blue-100 bg-blue-50 text-blue-700",
  },
};

export const weekDays = [
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
  "Dom",
] as const;
