
"use client";

import {
  ArrowUpRight,
  Clock,
  FileText,
  Loader2,
} from "lucide-react";

import type { Database } from "@/app/lib/supabase/models";

type Document =
  Database["public"]["Tables"]["documents"]["Row"];

interface DocumentCardProps {
  document: Document;
  onPreview: (document: Document) => void;
  isOpening?: boolean;
  disabled?: boolean;
}

function formatDate(value: string | null) {
  if (!value) return "Data desconhecida";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Data desconhecida";
  }

  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getFileExtension(name: string) {
  const extension = name.split(".").pop();

  return extension && extension !== name
    ? extension.toUpperCase()
    : "FICHEIRO";
}

export default function DocumentCard({
  document,
  onPreview,
  isOpening = false,
  disabled = false,
}: DocumentCardProps) {
  return (
    <article className="group flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-4 transition hover:border-[#BD9655]/60 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#002950]/5 text-[#002950]">
          <FileText size={22} aria-hidden="true" />
        </div>

        <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold tracking-wide text-gray-600">
          {getFileExtension(document.name)}
        </span>
      </div>

      <h3
        className="mt-4 truncate text-sm font-semibold text-gray-900"
        title={document.name}
      >
        {document.name}
      </h3>

      <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
        <Clock size={13} aria-hidden="true" />
        <span>
          Actualizado em {formatDate(document.updated_at)}
        </span>
      </div>

      <p className="mt-1 text-xs text-gray-500">
        Versão {document.version ?? 1}
      </p>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <button
          type="button"
          onClick={() => onPreview(document)}
          disabled={disabled || isOpening}
          aria-label={`Pré-visualizar ${document.name}`}
          className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#002950] px-3 text-xs font-medium text-white transition hover:bg-[#003968] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] focus-visible:ring-offset-2"
        >
          {isOpening ? (
            <Loader2
              size={14}
              className="animate-spin"
            />
          ) : (
            <ArrowUpRight size={14} />
          )}

          {isOpening ? "A abrir..." : "Abrir documento"}
        </button>
      </div>
    </article>
  );
}
