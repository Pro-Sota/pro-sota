
"use client";

import { useState } from "react";
import { getDocumentSignedUrl } from "@/actions/get_document_signed_url";

import DocumentCard from "./document_card";
import EmptyFolder from "./empty_folder";
import FolderCard from "./folder_card";

import type { Database } from "@/app/lib/supabase/models";
import DocumentPreviewModal from "@/app/components/document_preview_modal";

type Folder = Database["public"]["Tables"]["folders"]["Row"];
type Document = Database["public"]["Tables"]["documents"]["Row"];

interface DocumentGridViewProps {
  folders: Folder[];
  allFolders?: Folder[];
  documents: Document[];
  view: "grid" | "list";
  projectId: string;
}

export default function DocumentGridView({
  folders,
  allFolders = folders,
  documents,
  view,
  projectId,
}: DocumentGridViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selectedDocument, setSelectedDocument] =
    useState<Document | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [canDownload, setCanDownload] = useState(false);

  async function handlePreview(document: Document) {
    if (busyId) return;

    setError(null);
    setBusyId(document.document_id);

    try {
      const result = await getDocumentSignedUrl({
        projectId,
        filePath: document.file_path,
        fileName: document.name,
        mode: "preview",
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      setPreviewUrl(result.url);
      setCanDownload(result.canDownload);
      setSelectedDocument(document);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível abrir o documento.",
      );
    } finally {
      setBusyId(null);
    }
  }

  function closePreview() {
    setSelectedDocument(null);
    setPreviewUrl(null);
    setCanDownload(false);
  }

  if (folders.length === 0 && documents.length === 0) {
    return (
      <div className="flex h-full w-full flex-col">
        <EmptyFolder />
      </div>
    );
  }

  return (
    <>
      <div className="pb-6">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="grid auto-rows-min grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {folders.map((folder) => (
            <FolderCard
              key={folder.folder_id}
              folder={folder}
              folders={allFolders}
              view={view}
              projectId={projectId}
            />
          ))}

          {documents.map((document) => (
            <DocumentCard
              key={document.document_id}
              document={document}
              onPreview={handlePreview}
              isOpening={busyId === document.document_id}
              disabled={busyId !== null}
            />
          ))}
        </div>
      </div>

      {selectedDocument && previewUrl && (
        <DocumentPreviewModal
          document={selectedDocument}
          projectId={projectId}
          signedUrl={previewUrl}
          canDownload={canDownload}
          onClose={closePreview}
        />
      )}
    </>
  );
}
