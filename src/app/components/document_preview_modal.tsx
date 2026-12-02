
"use client";

import { useState } from "react";
import {
  X,
  Download,
  FileText,
  Loader2,
  AlertCircle,
} from "lucide-react";

import type { Database } from "@/app/lib/supabase/models";
import { getDocumentSignedUrl } from "@/actions/get_document_signed_url";


type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];

interface Props {
  document: DocumentRow;
  projectId: string;
  signedUrl: string;
  canDownload: boolean;
  onClose: () => void;
}

function getExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

import dynamic from "next/dynamic";

const DocumentPdfViewer = dynamic(
  () => import("./pdf_viewer_2"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-gray-100">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 size={18} className="animate-spin" />
          A preparar o visualizador...
        </div>
      </div>
    ),
  },
);

export default function DocumentPreviewModal({
  document,
  projectId,
  signedUrl,
  canDownload,
  onClose,
}: Props) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const extension = getExtension(document.name);

  const isPdf = extension === "pdf";

  const isImage = ["png", "jpg", "jpeg", "webp"].includes(
    extension,
  );

  const canPreview = isPdf || isImage;

  async function handleDownload() {
    if (!canDownload || downloading) return;

    setDownloading(true);
    setError(null);

    try {
      const result = await getDocumentSignedUrl({
        projectId,
        filePath: document.file_path,
        fileName: document.name,
        mode: "download",
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      window.location.assign(result.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível descarregar o documento.",
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Pré-visualização: ${document.name}`}
        className="flex h-[90vh] max-h-[900px] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <FileText
              size={20}
              className="shrink-0 text-[#002950]"
            />

            <div className="min-w-0">
              <h2
                className="truncate text-sm font-semibold text-gray-900"
                title={document.name}
              >
                {document.name}
              </h2>

              <p className="mt-0.5 text-xs text-gray-500">
                {extension.toUpperCase()} · v{document.version ?? 1}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {canDownload && (
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
              >
                {downloading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Download size={15} />
                )}

                <span className="hidden sm:inline">
                  Descarregar
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar pré-visualização"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
            >
              <X size={19} />
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex shrink-0 items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <main className="min-h-0 flex-1">
          {isPdf ? (
            <DocumentPdfViewer url={signedUrl} />
          ) : isImage ? (
            <div className="flex h-full items-center justify-center overflow-auto bg-gray-100 p-4 sm:p-8">
              <img
                src={signedUrl}
                alt={document.name}
                className="max-h-full max-w-full rounded-md object-contain shadow-md"
              />
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gray-100">
                <FileText
                  size={30}
                  className="text-gray-500"
                />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Pré-visualização indisponível
                </h3>

                <p className="mt-1 max-w-sm text-sm text-gray-500">
                  Este formato não pode ser visualizado directamente
                  na plataforma.
                </p>
              </div>

              {canDownload ? (
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="mt-2 inline-flex h-10 items-center gap-2 rounded-lg bg-[#002950] px-4 text-sm font-medium text-white transition hover:bg-[#003b70] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] focus-visible:ring-offset-2"
                >
                  {downloading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  Descarregar documento
                </button>
              ) : (
                <p className="text-xs text-gray-500">
                  O descarregamento está reservado aos administradores.
                </p>
              )}
            </div>
          )}
        </main>

        <footer className="flex shrink-0 items-center justify-between border-t border-gray-200 px-4 py-2.5 sm:px-6">
          <span className="text-xs text-gray-500">
            Arquivo do projecto
          </span>

          <span className="text-xs text-gray-500">
            {canDownload
              ? "Acesso de administrador"
              : "Acesso de leitura"}
          </span>
        </footer>
      </section>
    </div>
  );
}
