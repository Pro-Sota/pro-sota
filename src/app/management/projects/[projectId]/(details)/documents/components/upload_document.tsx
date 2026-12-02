
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  FilePlus,
  FileUp,
  Loader2,
  X,
  ChevronDown,
  CheckCircle2,
  UploadCloud,
  FolderOpen,
  FileText,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";

import { createClient } from "@/app/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type Folder = {
  folder_id: string;
  project_id: string;
  parent_id: string | null;
  name: string;
  type: string | null;
  sort_order: number | null;
  is_system: boolean | null;
  created_at: string | null;
  slug: string | null;
};

type Document = {
  document_id: string;
  project_id: string;
  folder_id: string;
  name: string;
};

type UploadMode = "new" | "version";

interface UploadDocumentProps {
  projectId?: string;
  projects?: {
    project_id: string;
    project_name: string;
  }[];
  open?: boolean;
  onClose?: () => void;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DOCUMENTS_BUCKET = "project_documents";

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function UploadDocument({
  projectId: providedProjectId,
  projects = [],
  open: controlledOpen,
  onClose,
}: UploadDocumentProps = {}) {
  const params = useParams();
  const router = useRouter();

  const routeProjectId =
    typeof params.projectId === "string" ? params.projectId : "";

  const [selectedProjectId, setSelectedProjectId] = useState("");

  const projectId =
    providedProjectId || routeProjectId || selectedProjectId;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [internalOpen, setInternalOpen] = useState(false);

  const open = controlledOpen ?? internalOpen;

  const [folders, setFolders] = useState<Folder[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);

  const [selectedFolderId, setSelectedFolderId] = useState("");
  const [selectedDocumentId, setSelectedDocumentId] = useState("");

  const [uploadMode, setUploadMode] = useState<UploadMode>("new");

  const [file, setFile] = useState<File | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [error, setError] = useState("");

  const supabase = useMemo(() => createClient(), []);

  const isProjectSelectorVisible =
    !providedProjectId && !routeProjectId;

  /* ------------------------------------------------------------------------ */
  /* Modal controls                                                           */
  /* ------------------------------------------------------------------------ */

  function setOpen(value: boolean) {
    if (controlledOpen === undefined) {
      setInternalOpen(value);
    }

    if (!value) {
      onClose?.();
    }
  }

  function resetForm() {
    setUploadMode("new");
    setSelectedFolderId("");
    setSelectedDocumentId("");
    setFile(null);
    setError("");
    setIsDragging(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function closeDialog() {
    if (uploading) return;

    setOpen(false);
    resetForm();
  }

  /* ------------------------------------------------------------------------ */
  /* Load project folders and documents                                       */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!open || !projectId) {
      setLoadingData(false);
      return;
    }

    let cancelled = false;

    async function loadData() {
      setLoadingData(true);
      setError("");

      try {
        const [
          { data: folderData, error: folderError },
          { data: documentData, error: documentError },
        ] = await Promise.all([
          supabase
            .from("folders")
            .select("*")
            .eq("project_id", projectId)
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true }),

          supabase
            .from("documents")
            .select("document_id, project_id, folder_id, name")
            .eq("project_id", projectId)
            .order("name", { ascending: true }),
        ]);

        if (cancelled) return;

        if (folderError) {
          throw new Error("Não foi possível carregar as pastas.");
        }

        if (documentError) {
          throw new Error("Não foi possível carregar os documentos.");
        }

        setFolders(folderData ?? []);
        setDocuments(documentData ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os dados do projecto."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [open, projectId, supabase]);

  /* ------------------------------------------------------------------------ */
  /* Folder options                                                           */
  /* ------------------------------------------------------------------------ */

  const folderOptions = useMemo(() => {
    function getFolderLabel(folder: Folder) {
      const parents: Folder[] = [];
      let currentParentId = folder.parent_id;

      while (currentParentId) {
        const parent = folders.find(
          (item) => item.folder_id === currentParentId
        );

        if (!parent) break;

        parents.unshift(parent);
        currentParentId = parent.parent_id;
      }

      return [...parents.map((parent) => parent.name), folder.name].join(
        " / "
      );
    }

    return folders
      .map((folder) => ({
        ...folder,
        label: getFolderLabel(folder),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [folders]);

  const availableDocuments = useMemo(() => {
    if (!selectedFolderId) return [];

    return documents
      .filter(
        (document) => document.folder_id === selectedFolderId
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [documents, selectedFolderId]);

  /* ------------------------------------------------------------------------ */
  /* Selection handlers                                                       */
  /* ------------------------------------------------------------------------ */

  function handleProjectChange(nextProjectId: string) {
    setSelectedProjectId(nextProjectId);

    setFolders([]);
    setDocuments([]);

    setLoadingData(Boolean(nextProjectId));

    resetForm();
  }

  function handleFolderChange(folderId: string) {
    setSelectedFolderId(folderId);
    setSelectedDocumentId("");
    setError("");
  }

  function handleModeChange(mode: UploadMode) {
    setUploadMode(mode);
    setSelectedDocumentId("");
    setError("");
  }

  /* ------------------------------------------------------------------------ */
  /* File handlers                                                            */
  /* ------------------------------------------------------------------------ */

  const selectFile = useCallback((selectedFile: File | null) => {
    if (!selectedFile) return;

    if (selectedFile.size === 0) {
      setError("O ficheiro seleccionado está vazio.");
      return;
    }

    setFile(selectedFile);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    selectFile(event.target.files?.[0] ?? null);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    if (!uploading) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    if (uploading) return;

    const droppedFile = event.dataTransfer.files?.[0];

    if (droppedFile) {
      selectFile(droppedFile);
    }
  }

  function removeFile() {
    if (uploading) return;

    setFile(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Upload                                                                   */
  /* ------------------------------------------------------------------------ */

  async function handleUpload() {
    if (!projectId) {
      setError("Não foi possível identificar o projecto.");
      return;
    }

    if (!file) {
      setError("Seleccione um documento.");
      return;
    }

    if (!selectedFolderId) {
      setError("Seleccione uma pasta.");
      return;
    }

    if (
      uploadMode === "version" &&
      !availableDocuments.some(
        (document) => document.document_id === selectedDocumentId
      )
    ) {
      setError("Seleccione um documento válido para actualizar.");
      return;
    }

    setUploading(true);
    setError("");

    let uploadedPath: string | null = null;

    try {
      const originalName = file.name.trim();

      const safeName = originalName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "_");

      const fileId = crypto.randomUUID();

      uploadedPath = `${projectId}/${selectedFolderId}/${fileId}-${safeName}`;

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          "A sua sessão expirou. Inicie sessão novamente."
        );
      }

      /* Upload physical file */

      const { error: storageError } = await supabase.storage
        .from(DOCUMENTS_BUCKET)
        .upload(uploadedPath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (storageError) {
        console.error("Supabase Storage upload failed:", {
          message: storageError.message,
          name: storageError.name,
          path: uploadedPath,
          bucket: DOCUMENTS_BUCKET,
        });

        throw new Error(
          storageError.message ===
            "new row violates row-level security policy"
            ? "Não tem permissão para carregar documentos nesta pasta. Verifique as permissões do projecto."
            : `Falha ao carregar o ficheiro: ${storageError.message}`
        );
      }

      /* -------------------------------------------------------------------- */
      /* New document                                                         */
      /* -------------------------------------------------------------------- */

      if (uploadMode === "new") {
        const { data: existingDocument, error: existingError } =
          await supabase
            .from("documents")
            .select("document_id")
            .eq("project_id", projectId)
            .eq("folder_id", selectedFolderId)
            .eq("name", originalName)
            .maybeSingle();

        if (existingError) {
          throw existingError;
        }

        if (existingDocument) {
          throw new Error(
            "Já existe um documento com este nome nesta pasta. Seleccione 'Nova versão' para adicionar uma nova versão."
          );
        }

        const { data: document, error: documentError } =
          await supabase
            .from("documents")
            .insert({
              folder_id: selectedFolderId,
              project_id: projectId,
              name: originalName,
              file_path: uploadedPath,
            })
            .select("document_id")
            .single();

        if (documentError) {
          throw documentError;
        }

        const { error: versionError } = await supabase
          .from("document_versions")
          .insert({
            document_id: document.document_id,
            version_number: 1,
            file_path: uploadedPath,
            uploaded_by: user.id,
          });

        if (versionError) {
          await supabase
            .from("documents")
            .delete()
            .eq("document_id", document.document_id);

          throw versionError;
        }
      }

      /* -------------------------------------------------------------------- */
      /* New version                                                          */
      /* -------------------------------------------------------------------- */

      if (uploadMode === "version") {
        const { data: latestVersion, error: latestVersionError } =
          await supabase
            .from("document_versions")
            .select("version_number")
            .eq("document_id", selectedDocumentId)
            .order("version_number", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (latestVersionError) {
          throw latestVersionError;
        }

        const nextVersion =
          (latestVersion?.version_number ?? 0) + 1;

        const { error: versionError } = await supabase
          .from("document_versions")
          .insert({
            document_id: selectedDocumentId,
            version_number: nextVersion,
            file_path: uploadedPath,
            uploaded_by: user.id,
          });

        if (versionError) {
          throw versionError;
        }
      }

      console.log({
        userId: user.id,
        projectId,
        selectedFolderId,
        uploadedPath,
      });

      /* Success */

      setOpen(false);
      resetForm();

      router.refresh();
    } catch (err) {
      console.error("Upload document error:", err);

      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from(DOCUMENTS_BUCKET)
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("Storage cleanup failed:", cleanupError);
        }
      }

      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar o documento."
      );
    } finally {
      setUploading(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <>
      {/* Trigger */}

      {controlledOpen === undefined && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Carregar documento"
          className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#BD9655] px-3.5 py-2.5 text-sm font-medium text-[#002950] transition-colors hover:bg-[#a98448] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] focus-visible:ring-offset-2"
        >
          <FilePlus className="h-4 w-4" />
          Carregar documento
        </button>
      )}

      {/* Modal */}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDialog();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-document-title"
            className="my-auto flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
          >

            {/* Header */}
            <div className="flex w-full shrink-0 items-start justify-between gap-4 border-b border-gray-200 bg-white px-6 py-5">
              <div className="min-w-0">
                <h2
                  id="upload-document-title"
                  className="text-base font-semibold leading-6 text-gray-900"
                >
                  Carregar documento
                </h2>

                <p className="mt-0.5 text-sm leading-5 text-gray-500">
                  Adicione um documento ao arquivo do projecto.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDialog}
                disabled={uploading}
                aria-label="Fechar"
                style={{ width: 32, height: 32, flex: "none" }}
                className="-mr-2 -mt-1 inline-flex items-center justify-center overflow-hidden rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{ width: 16, height: 16, flex: "none" }}
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">

              {/* Project */}

              {isProjectSelectorVisible && (
                <section className="space-y-2">
                  <label
                    htmlFor="document-project"
                    className="block text-sm font-medium text-gray-800"
                  >
                    Projecto
                  </label>

                  <div className="relative">
                    <select
                      id="document-project"
                      value={selectedProjectId}
                      disabled={uploading}
                      onChange={(event) =>
                        handleProjectChange(event.target.value)
                      }
                      className="h-11 w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-900 outline-none transition-colors focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/15 disabled:cursor-not-allowed disabled:bg-gray-50"
                    >
                      <option value="">
                        Seleccione um projecto
                      </option>

                      {projects.map((project) => (
                        <option
                          key={project.project_id}
                          value={project.project_id}
                        >
                          {project.project_name}
                        </option>
                      ))}
                    </select>

                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  </div>

                  {projects.length === 0 && (
                    <p className="text-xs text-amber-600">
                      Não existem projectos disponíveis para carregamento.
                    </p>
                  )}
                </section>
              )}

              {/* Upload type */}

              <section className="space-y-2">
                <p className="text-sm font-medium text-gray-800">
                  Tipo de carregamento
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleModeChange("new")}
                    disabled={uploading}
                    aria-pressed={uploadMode === "new"}
                    className={`flex min-h-[88px] items-start gap-3 rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50 ${uploadMode === "new"
                      ? "border-[#BD9655] bg-[#BD9655]/5"
                      : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {uploadMode === "new" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#BD9655]" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-gray-300" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        Novo documento
                      </p>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        Criar um novo documento no projecto.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange("version")}
                    disabled={uploading}
                    aria-pressed={uploadMode === "version"}
                    className={`flex min-h-[88px] items-start gap-3 rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50 ${uploadMode === "version"
                      ? "border-[#BD9655] bg-[#BD9655]/5"
                      : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {uploadMode === "version" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#BD9655]" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-gray-300" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        Nova versão
                      </p>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        Actualizar um documento existente.
                      </p>
                    </div>
                  </button>
                </div>
              </section>

              {/* Destination */}

              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-[#BD9655]" />

                  <h3 className="text-sm font-semibold text-gray-800">
                    Localização
                  </h3>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="document-folder"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Pasta de destino
                  </label>

                  <div className="relative">
                    <select
                      id="document-folder"
                      value={selectedFolderId}
                      onChange={(event) =>
                        handleFolderChange(event.target.value)
                      }
                      disabled={
                        loadingData ||
                        uploading ||
                        !projectId
                      }
                      className="h-11 w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-900 outline-none transition-colors focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/15 disabled:cursor-not-allowed disabled:bg-gray-50"
                    >
                      <option value="">
                        {loadingData
                          ? "A carregar pastas..."
                          : !projectId
                            ? "Seleccione primeiro um projecto"
                            : "Seleccione uma pasta"}
                      </option>

                      {folderOptions.map((folder) => (
                        <option
                          key={folder.folder_id}
                          value={folder.folder_id}
                        >
                          {folder.label}
                        </option>
                      ))}
                    </select>

                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  </div>

                  {projectId &&
                    !loadingData &&
                    folders.length === 0 && (
                      <p className="text-xs text-amber-600">
                        Crie uma pasta antes de carregar um documento.
                      </p>
                    )}
                </div>

                {/* Existing document */}

                {uploadMode === "version" && (
                  <div className="space-y-2">
                    <label
                      htmlFor="existing-document"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Documento existente
                    </label>

                    <div className="relative">
                      <select
                        id="existing-document"
                        value={selectedDocumentId}
                        onChange={(event) => {
                          setSelectedDocumentId(event.target.value);
                          setError("");
                        }}
                        disabled={
                          loadingData ||
                          uploading ||
                          !selectedFolderId
                        }
                        className="h-11 w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-900 outline-none transition-colors focus:border-[#BD9655] focus:ring-2 focus:ring-[#BD9655]/15 disabled:cursor-not-allowed disabled:bg-gray-50"
                      >
                        <option value="">
                          {!selectedFolderId
                            ? "Seleccione primeiro uma pasta"
                            : availableDocuments.length === 0
                              ? "Não existem documentos nesta pasta"
                              : "Seleccione um documento"}
                        </option>

                        {availableDocuments.map((document) => (
                          <option
                            key={document.document_id}
                            value={document.document_id}
                          >
                            {document.name}
                          </option>
                        ))}
                      </select>

                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    </div>

                    <p className="text-xs leading-5 text-gray-500">
                      A nova versão será adicionada ao histórico do documento.
                    </p>
                  </div>
                )}
              </section>

              {/* File upload */}

              <section className="space-y-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#BD9655]" />

                  <h3 className="text-sm font-semibold text-gray-800">
                    {uploadMode === "version"
                      ? "Ficheiro da nova versão"
                      : "Documento"}
                  </h3>
                </div>

                <input
                  ref={fileInputRef}
                  id="document-file"
                  type="file"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="sr-only"
                />

                {!file ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`flex min-h-[150px] flex-col items-center justify-center rounded-lg border border-dashed px-5 py-6 text-center transition-colors ${isDragging
                      ? "border-[#BD9655] bg-[#BD9655]/10"
                      : "border-gray-300 bg-gray-50/70 hover:border-[#BD9655] hover:bg-[#BD9655]/5"
                      }`}
                  >
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#BD9655]/10">
                      <UploadCloud className="h-5 w-5 text-[#BD9655]" />
                    </div>

                    <p className="text-sm font-medium text-gray-800">
                      Arraste o ficheiro para aqui
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      ou seleccione um ficheiro do seu computador
                    </p>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="mt-4 inline-flex h-9 items-center gap-2 rounded-md border border-gray-200 bg-white px-3.5 text-sm font-medium text-gray-700 transition-colors hover:border-[#BD9655] hover:text-[#002950] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FileUp className="h-4 w-4" />
                      Seleccionar ficheiro
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50/70 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#BD9655]/10">
                      <FileText className="h-5 w-5 text-[#BD9655]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {file.name}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>

                    {!uploading && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          aria-label="Alterar ficheiro"
                          title="Alterar ficheiro"
                          className="rounded-md p-2 text-gray-500 transition-colors hover:bg-white hover:text-[#002950] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BD9655]"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={removeFile}
                          aria-label="Remover ficheiro"
                          title="Remover ficheiro"
                          className="rounded-md p-2 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-xs text-gray-500">
                  O ficheiro será guardado no arquivo documental do projecto.
                </p>
              </section>

              {/* Loading / error */}

              {loadingData && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  A carregar dados do projecto...
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                  <X className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </div>


            {/* Footer */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 bg-white px-6 py-4">
              <button
                type="button"
                onClick={closeDialog}
                disabled={uploading}
                className="h-9 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleUpload}
                disabled={
                  uploading ||
                  loadingData ||
                  !projectId ||
                  !file ||
                  !selectedFolderId ||
                  (uploadMode === "version" && !selectedDocumentId)
                }
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#002950] px-4 text-sm font-medium text-white transition-colors hover:bg-[#003b70] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    A carregar...
                  </>
                ) : (
                  <>
                    {uploadMode === "version" ? (
                      <RefreshCw className="h-4 w-4" />
                    ) : (
                      <FileUp className="h-4 w-4" />
                    )}

                    {uploadMode === "version"
                      ? "Carregar nova versão"
                      : "Carregar documento"}
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
