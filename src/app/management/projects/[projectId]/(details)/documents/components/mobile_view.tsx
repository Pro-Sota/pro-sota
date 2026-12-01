
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Plus,
  X,
} from "lucide-react";

import type { Database } from "@/app/lib/supabase/models";
import DocumentSidebar from "./document_side_bar";
import CreateFolderDialog from "./create_folder_dialog";
import UploadDocument from "./upload_document";

type Folder = Database["public"]["Tables"]["folders"]["Row"];

interface MobileViewProps {
  projectId: string;
  view: "grid" | "list";
  folders: Folder[];
  setSidebarOpen: (open: boolean) => void;
}

export default function MobileView({
  projectId,
  view,
  folders,
  setSidebarOpen,
}: MobileViewProps) {
  const pathname = usePathname();

  const [addMenuOpen, setAddMenuOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (addMenuOpen) {
          setAddMenuOpen(false);
          return;
        }

        setSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [setSidebarOpen, addMenuOpen]);

  return (
    <div className="lg:hidden">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Fechar menu de pastas"
        className="
          fixed inset-x-0 bottom-0 z-40
          top-[var(--project-navbar-height,0px)]
          cursor-default bg-black/45
          backdrop-blur-[1px]
        "
        onClick={() => setSidebarOpen(false)}
      />

      {/* Mobile drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-document-sidebar-title"
        className="
          fixed bottom-0 left-0 z-50
          top-[var(--project-navbar-height,0px)]
          flex w-72 max-w-[85vw]
          flex-col overflow-hidden
          border-r border-[#002950]/15
          bg-white shadow-2xl
        "
      >
        {/* Header */}
        <div className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-2 bg-[#002950] px-3">
          <div className="min-w-0 flex-1">
            <h2
              id="mobile-document-sidebar-title"
              className="truncate text-sm font-semibold text-white"
            >
              Documentos do projecto
            </h2>

            <p className="mt-0.5 text-xs text-white/65">
              Navegação de pastas
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {/* Add selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setAddMenuOpen((current) => !current)
                }
                aria-expanded={addMenuOpen}
                aria-haspopup="true"
                className="
                  flex h-9 items-center gap-1.5
                  rounded-lg bg-white/10 px-2.5
                  text-sm font-medium text-white
                  transition-colors
                  hover:bg-white/20
                  focus-visible:outline-none
                  focus-visible:ring-2 focus-visible:ring-white
                "
              >
                <Plus className="h-4 w-4" aria-hidden="true" />

                <span>Adicionar</span>

                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${addMenuOpen ? "rotate-180" : ""
                    }`}
                  aria-hidden="true"
                />
              </button>

              {addMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Fechar menu de adição"
                    className="fixed inset-0 z-30 cursor-default"
                    onClick={() => setAddMenuOpen(false)}
                  />

                  <div
                    className="
                      absolute right-0 top-full z-40 mt-2
                      w-60 rounded-lg
                      border border-gray-200
                      bg-white p-2 shadow-xl
                    "
                  >
                    <div className="flex flex-col gap-2">
                      <CreateFolderDialog
                        folders={folders}
                        parentFolderId={null}
                        onCreated={() => setAddMenuOpen(false)}
                      />

                      <UploadDocument projectId={projectId} />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Close drawer */}
            <button
              type="button"
              onClick={() => {
                setAddMenuOpen(false);
                setSidebarOpen(false);
              }}
              className="
                flex h-9 w-9 items-center justify-center
                rounded-lg text-white/80
                transition-colors
                hover:bg-white/10 hover:text-white
                focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-white
              "
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sidebar content */}
        <div className="min-h-0 flex-1 overflow-hidden">
          <DocumentSidebar
            projectId={projectId}
            view={view}
            folders={folders}
          />
        </div>
      </aside>
    </div>
  );
}
