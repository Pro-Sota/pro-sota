"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Check,
  ChevronDown,
  FileText,
  Folder as FolderIcon,
  FolderOpen,
  Grid,
  List,
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import CreateFolderDialog from "./create_folder_dialog";
import UploadDocument from "./upload_document";

import type { Database } from "@/app/lib/supabase/models";

type Folder = Database["public"]["Tables"]["folders"]["Row"];
type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];

const viewOptions = [
  { value: "list", label: "Lista", ariaLabel: "Mudar para vista em lista", icon: List },
  { value: "grid", label: "Grelha", ariaLabel: "Mudar para vista em grelha", icon: Grid },
] as const;

type ViewMode = (typeof viewOptions)[number]["value"];

const ROOT_LABEL = "Todos os documentos";

interface DocumentToolbarProps {
  folders: Folder[];
  view: ViewMode;
  projectId: string;
  /** Currently opened folder (null = root). Driven by the `folder` search param. */
  currentFolderId?: string | null;
  /** Latest documents across the project (the toolbar shows the 5 most recent). */
  recentDocuments?: DocumentRow[];
  /** Called when a recent document is tapped. Defaults to opening its folder with ?document=<id>. */
  onOpenDocument?: (doc: DocumentRow) => void;
  onChanged?: () => void;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const relativeTime = new Intl.RelativeTimeFormat("pt", { numeric: "auto" });

function formatRelative(date: string | null | undefined): string {
  if (!date) return "";
  const diffSeconds = (new Date(date).getTime() - Date.now()) / 1000;

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];

  for (const [unit, size] of units) {
    if (Math.abs(diffSeconds) >= size) {
      return relativeTime.format(Math.round(diffSeconds / size), unit);
    }
  }
  return "agora mesmo";
}

type FlatFolder = { folder: Folder; depth: number };

/** Depth-first flattening so children render right below their parent. */
function flattenFolders(
  folders: Folder[],
  parentId: string | null = null,
  depth = 0,
  seen = new Set<string>()
): FlatFolder[] {
  return folders
    .filter((f) => (f.parent_id ?? null) === parentId)
    .sort((a, b) => a.name.localeCompare(b.name, "pt"))
    .flatMap((folder) => {
      if (seen.has(folder.folder_id)) return []; // guard against cycles
      seen.add(folder.folder_id);
      return [
        { folder, depth },
        ...flattenFolders(folders, folder.folder_id, depth + 1, seen),
      ];
    });
}

function getPath(folders: Folder[], id: string | null): Folder[] {
  const path: Folder[] = [];
  let current = folders.find((f) => f.folder_id === id);
  while (current && path.length < 20) {
    path.unshift(current);
    const parentId = current.parent_id;
    current = parentId ? folders.find((f) => f.folder_id === parentId) : undefined;
  }
  return path;
}

/* -------------------------------------------------------------------------- */
/* Bottom sheet folder picker (mobile)                                        */
/* -------------------------------------------------------------------------- */

function FolderPicker({
  folders,
  currentFolderId,
  onSelect,
  recentDocuments,
  onOpenDocument,
  pending,
}: {
  folders: Folder[];
  currentFolderId: string | null;
  onSelect: (id: string | null) => void;
  recentDocuments: DocumentRow[];
  onOpenDocument: (doc: DocumentRow) => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const tree = useMemo(() => flattenFolders(folders), [folders]);
  const path = useMemo(
    () => getPath(folders, currentFolderId),
    [folders, currentFolderId]
  );

  const current = path[path.length - 1];
  const title = current?.name ?? ROOT_LABEL;
  const parentPath = path.slice(0, -1).map((f) => f.name).join(" / ");

  // Escape to close, lock background scroll, move focus into the sheet.
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      triggerRef.current?.focus();
    };
  }, [open]);

  const recent = useMemo(
    () =>
      [...recentDocuments]
        .sort(
          (a, b) =>
            new Date(b.updated_at ?? b.created_at ?? 0).getTime() -
            new Date(a.updated_at ?? a.created_at ?? 0).getTime()
        )
        .slice(0, 5),
    [recentDocuments]
  );

  const folderNames = useMemo(
    () => new Map(folders.map((f) => [f.folder_id, f.name])),
    [folders]
  );

  function select(id: string | null) {
    setOpen(false);
    if (id !== currentFolderId) onSelect(id);
  }

  function openDocument(doc: DocumentRow) {
    setOpen(false);
    onOpenDocument(doc);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Pasta atual: ${title}. Mudar de pasta`}
        className={cx(
          "flex h-11 w-full min-w-0 items-center gap-3 rounded-lg",
          "border border-gray-200 bg-white px-3 text-left shadow-sm",
          "transition-colors hover:bg-gray-50 active:bg-gray-100",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-[#BD9655] focus-visible:ring-offset-2",
          pending && "opacity-70"
        )}
      >
        <FolderOpen
          className="h-5 w-5 shrink-0 text-[#BD9655]"
          aria-hidden="true"
        />

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold leading-tight text-[#002950]">
            {title}
          </span>
          {parentPath && (
            <span className="block truncate text-xs leading-tight text-gray-500">
              {parentPath}
            </span>
          )}
        </span>

        <ChevronDown
          className="h-4 w-4 shrink-0 text-gray-400"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="fixed inset-0 z-40 sm:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-[#002950]/40"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />

          {/* Sheet */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Selecionar pasta"
            className="absolute inset-x-0 bottom-0 flex max-h-[75dvh] flex-col rounded-t-2xl bg-white shadow-2xl"
          >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-gray-300" />

            <div className="flex items-center justify-between px-4 pb-2 pt-3">
              <h2 className="text-base font-semibold text-[#002950]">
                Selecionar pasta
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]">
              {recent.length > 0 && (
                <section aria-labelledby="recent-docs-heading" className="mb-2">
                  <h3
                    id="recent-docs-heading"
                    className="px-4 pb-1 pt-2 text-sm font-semibold text-gray-500"
                  >
                    Documentos recentes
                  </h3>
                  <ul className="px-2">
                    {recent.map((doc) => (
                      <RecentRow
                        key={doc.document_id}
                        name={doc.name}
                        meta={`${formatRelative(doc.updated_at ?? doc.created_at)} em ${
                          (doc.folder_id && folderNames.get(doc.folder_id)) ||
                          ROOT_LABEL
                        }`}
                        onClick={() => openDocument(doc)}
                      />
                    ))}
                  </ul>
                </section>
              )}

              <h3 className="border-t border-gray-100 px-4 pb-1 pt-4 text-sm font-semibold text-gray-500">
                Pastas
              </h3>
              <ul className="px-2">
              <FolderRow
                label={ROOT_LABEL}
                depth={0}
                selected={currentFolderId === null}
                icon={FolderOpen}
                onClick={() => select(null)}
              />

              {tree.map(({ folder, depth }) => (
                <FolderRow
                  key={folder.folder_id}
                  label={folder.name}
                  depth={depth}
                  selected={folder.folder_id === currentFolderId}
                  icon={FolderIcon}
                  onClick={() => select(folder.folder_id)}
                />
              ))}

              {tree.length === 0 && (
                <li className="px-3 py-6 text-center text-sm text-gray-500">
                  Ainda não existem pastas. Crie a primeira com “Nova pasta”.
                </li>
              )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RecentRow({
  name,
  meta,
  onClick,
}: {
  name: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-gray-100 active:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#002950]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#002950]/5">
          <FileText className="h-4 w-4 text-[#002950]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-gray-900">
            {name}
          </span>
          <span className="block truncate text-xs text-gray-500">{meta}</span>
        </span>
      </button>
    </li>
  );
}

function FolderRow({
  label,
  depth,
  selected,
  icon: Icon,
  onClick,
}: {
  label: string;
  depth: number;
  selected: boolean;
  icon: typeof FolderIcon;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={selected ? "true" : undefined}
        style={{ paddingLeft: `${12 + Math.min(depth, 5) * 16}px` }}
        className={cx(
          "flex min-h-11 w-full items-center gap-3 rounded-lg py-2 pr-3 text-left text-sm",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#002950]",
          selected
            ? "bg-[#BD9655]/15 font-semibold text-[#002950]"
            : "text-gray-700 hover:bg-gray-100 active:bg-gray-200"
        )}
      >
        <Icon
          className={cx(
            "h-4 w-4 shrink-0",
            selected ? "text-[#BD9655]" : "text-gray-400"
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {selected && (
          <Check className="h-4 w-4 shrink-0 text-[#002950]" aria-hidden="true" />
        )}
      </button>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/* Toolbar                                                                    */
/* -------------------------------------------------------------------------- */

export default function DocumentToolbar({
  folders,
  view,
  projectId,
  currentFolderId = null,
  recentDocuments = [],
  onOpenDocument,
  onChanged,
}: DocumentToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function updateParams(
    mutate: (params: URLSearchParams) => void,
    mode: "push" | "replace"
  ) {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);

    const query = params.toString();
    const url = query ? `${pathname}?${query}` : pathname;

    startTransition(() => {
      if (mode === "push") router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    });
  }

  function setView(newView: ViewMode) {
    if (newView === view) return;
    updateParams((p) => p.set("view", newView), "replace");
  }

  function selectFolder(id: string | null) {
    updateParams((p) => {
      if (id) p.set("folder", id);
      else p.delete("folder");
    }, "push");
  }

  function openDocument(doc: DocumentRow) {
    if (onOpenDocument) {
      onOpenDocument(doc);
      return;
    }
    updateParams((p) => {
      if (doc.folder_id) p.set("folder", doc.folder_id);
      else p.delete("folder");
      p.set("document", doc.document_id);
    }, "push");
  }

  function handleChanged() {
    if (onChanged) onChanged();
    else router.refresh();
  }

  return (
    <div
      className={cx(
        "flex min-w-0 flex-wrap items-center gap-2",
        "sm:flex-nowrap sm:justify-between sm:gap-3"
      )}
    >
      {/* Mobile: current folder, tap to switch */}
      <div className="order-1 min-w-0 flex-1 sm:hidden">
        <FolderPicker
          folders={folders}
          currentFolderId={currentFolderId}
          onSelect={selectFolder}
          recentDocuments={recentDocuments}
          onOpenDocument={openDocument}
          pending={isPending}
        />
      </div>

      {/* Actions: single instances, 2-column grid on mobile, inline on desktop */}
      <div
        className={cx(
          "order-3 grid w-full grid-cols-2 gap-2",
          "sm:order-2 sm:inline-grid sm:w-auto",
          // Force both triggers to the same size, whatever their own styles are
          "[&>*]:min-w-0 [&>*]:w-full",
          "[&_button]:h-11 [&_button]:w-full [&_button]:justify-center",
          "sm:[&_button]:h-10"
        )}
      >
        <CreateFolderDialog
          folders={folders}
          parentFolderId={currentFolderId}
          onCreated={handleChanged}
        />
        <UploadDocument
          projectId={projectId}
           />
      </div>

      {/* View selector */}
      <div
        role="group"
        aria-label="Modo de visualização"
        className="order-2 flex h-11 shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 sm:order-3 sm:h-10"
      >
        {viewOptions.map(({ value, label, ariaLabel, icon: Icon }) => {
          const active = view === value;

          return (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              aria-label={ariaLabel}
              aria-pressed={active}
              title={ariaLabel}
              className={cx(
                "inline-flex h-full shrink-0 items-center justify-center gap-2",
                "rounded-md px-2.5 text-sm font-medium transition-colors duration-150 sm:px-3",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#002950]",
                active
                  ? "bg-[#BD9655] text-[#002950] shadow-sm"
                  : "text-gray-600 hover:bg-gray-200/70 hover:text-[#002950]"
              )}
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}