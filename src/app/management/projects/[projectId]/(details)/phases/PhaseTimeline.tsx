
"use client";

import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

import type { Database } from "@/app/lib/supabase/models";

type PhaseRow =
  Database["public"]["Tables"]["project_phases"]["Row"];

type Phase = Pick<
  PhaseRow,
  | "phase_id"
  | "project_id"
  | "name"
  | "status"
  | "sort_order"
  | "planned_end"
  | "progress"
>;

type Props = {
  phases: Phase[];
  selectedPhaseId?: string;
  onSelectPhaseAction?: (phaseId: string) => void;
};

const STATUS_STYLES: Record<string, { circle: string }> = {
  completed: {
    circle: "border-green-600 bg-green-600 text-white",
  },
  in_progress: {
    circle: "border-[#BD9655] bg-white text-[#8B6A2F]",
  },
  not_started: {
    circle: "border-slate-300 bg-white text-slate-500",
  },
};

export function PhaseTimeline({
  phases,
  selectedPhaseId,
  onSelectPhaseAction,
}: Props) {
  const router = useRouter();

  const sortedPhases = [...phases].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );

  if (sortedPhases.length === 0) {
    return null;
  }

  const completedCount = sortedPhases.filter(
    (phase) => phase.status === "completed"
  ).length;

  const currentPhase = sortedPhases.find(
    (phase) => phase.status === "in_progress"
  );

  const currentProgress = Math.min(
    100,
    Math.max(0, currentPhase?.progress ?? 0)
  );

  const fillPercent =
    sortedPhases.length === 1
      ? completedCount === 1
        ? 100
        : currentProgress
      : Math.min(
          100,
          ((completedCount + currentProgress / 100) /
            (sortedPhases.length - 1)) *
            100
        );

  return (
    <div className="relative">
      {sortedPhases.length > 1 && (
        <>
          <div
            aria-hidden="true"
            className="absolute left-5 right-5 top-5 hidden h-1 rounded-full bg-slate-100 md:block"
          />

          <div
            aria-hidden="true"
            className="absolute left-5 top-5 hidden h-1 rounded-full bg-[#BD9655] transition-all duration-500 md:block"
            style={{
              width: `calc(${fillPercent}% - ${
                (fillPercent / 100) * 40
              }px)`,
            }}
          />
        </>
      )}

      <div className="relative flex flex-col items-stretch gap-4 md:flex-row md:items-start md:gap-0">
        {sortedPhases.map((phase, index) => {
          const isSelected = phase.phase_id === selectedPhaseId;

          const styles =
            STATUS_STYLES[phase.status ?? "not_started"] ??
            STATUS_STYLES.not_started;

          return (
            <button
              key={phase.phase_id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelectPhaseAction?.(phase.phase_id);
              }}
              onDoubleClick={() => {
                router.push(
                  `/management/projects/${phase.project_id}/phases/${phase.phase_id}`
                );
              }}
              title={`${phase.name} — duplo clique para abrir`}
              className={`
                flex flex-1 flex-row items-center gap-3 rounded-lg
                px-2 py-3 text-left transition-colors
                focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-[#002950] focus-visible:ring-offset-2
                md:flex-col md:gap-0 md:py-0 md:text-center
                ${
                  isSelected
                    ? "bg-amber-50 md:bg-transparent"
                    : "hover:bg-slate-50 md:hover:bg-transparent"
                }
              `}
            >
              <div
                className={`
                  relative z-10 flex h-10 w-10 shrink-0 items-center
                  justify-center rounded-full border-2 text-sm font-bold
                  ${styles.circle}
                  ${
                    isSelected
                      ? "ring-2 ring-[#BD9655] ring-offset-2"
                      : ""
                  }
                `}
              >
                {phase.status === "completed" ? (
                  <Check className="h-5 w-5" />
                ) : (
                  index + 1
                )}
              </div>

              <div className="min-w-0 md:mt-3">
                <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
                  {phase.name}
                </h3>

                <p className="mt-1 font-mono text-xs text-slate-500">
                  {phase.planned_end ?? "Datas a definir"}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  {phase.progress ?? 0}%
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
