
"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Folder } from "lucide-react";

import CreateFolderDialog, {
  type FolderRow,
} from "./create_folder_dialog";

type FolderTreeProps = {
  folders: FolderRow[];
  onFoldersChange: React.Dispatch<
    React.SetStateAction<FolderRow[]>
  >;
};

type FolderTreeNodeProps = {
  folder: FolderRow;
  folders: FolderRow[];
  onFoldersChange: React.Dispatch<
    React.SetStateAction<FolderRow[]>
  >;
};

function sortFolders(items: FolderRow[]) {
  return [...items].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}

function FolderTreeNode({
  folder,
  folders,
  onFoldersChange,
}: FolderTreeNodeProps) {
  const [expanded, setExpanded] = useState(false);

  const children = useMemo(
    () =>
      sortFolders(
        folders.filter(
          (item) =>
            item.project_id === folder.project_id &&
            item.parent_id === folder.folder_id,
        ),
      ),
    [folders, folder.project_id, folder.folder_id],
  );

  function handleCreated(newFolder: FolderRow) {
    onFoldersChange((current) => {
      if (
        current.some(
          (item) => item.folder_id === newFolder.folder_id,
        )
      ) {
        return current;
      }

      return [...current, newFolder];
    });

    if (newFolder.parent_id === folder.folder_id) {
      setExpanded(true);
    }
  }

  return (
    <div className="min-w-0">
      <div
        className="
          group flex min-w-0 items-center gap-2
          rounded-md bg-[#002950]
          px-2 py-1.5 text-white
          transition-colors duration-150
          hover:bg-[#003B70]
        "
      >
        {children.length > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            aria-label={
              expanded
                ? `Fechar ${folder.name}`
                : `Abrir ${folder.name}`
            }
            aria-expanded={expanded}
            className="
              flex h-6 w-6 shrink-0 items-center justify-center
              rounded text-white/80
              transition-colors
              hover:bg-white/10 hover:text-white
              focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-white
            "
          >
            <ChevronRight
              className={`h-4 w-4 transition-transform duration-150 ${
                expanded ? "rotate-90" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        ) : (
          <span className="h-6 w-6 shrink-0" aria-hidden="true" />
        )}

        <Folder
          className="h-4 w-4 shrink-0 text-[#BD9655]"
          aria-hidden="true"
        />

        <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
          {folder.name}
        </span>

        <div className="shrink-0 opacity-80 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <CreateFolderDialog
            folders={folders}
            parentFolderId={folder.folder_id}
            onCreated={handleCreated}
          />
        </div>
      </div>

      {expanded && children.length > 0 && (
        <div className="ml-5 mt-1 border-l border-[#002950]/25 pl-3">
          <div className="space-y-1">
            {children.map((child) => (
              <FolderTreeNode
                key={child.folder_id}
                folder={child}
                folders={folders}
                onFoldersChange={onFoldersChange}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function FolderTree({
  folders,
  onFoldersChange,
}: FolderTreeProps) {
  const rootFolders = useMemo(
    () =>
      sortFolders(
        folders.filter((folder) => folder.parent_id === null),
      ),
    [folders],
  );

  if (rootFolders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
        <Folder
          className="mb-3 h-8 w-8 text-[#002950]/40"
          aria-hidden="true"
        />

        <p className="text-sm font-medium text-[#002950]">
          Nenhuma pasta criada
        </p>

        <p className="mt-1 text-xs text-gray-500">
          Crie uma pasta para organizar os documentos.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {rootFolders.map((folder) => (
        <FolderTreeNode
          key={folder.folder_id}
          folder={folder}
          folders={folders}
          onFoldersChange={onFoldersChange}
        />
      ))}
    </div>
  );
}
