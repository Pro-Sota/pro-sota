
"use client";

import {
  ChevronDown,
  ChevronRight,
  Folder,
} from "lucide-react";
import { usePathname } from "next/navigation";

import type { FolderItemType } from "../types";
import { capitalize } from "@/app/lib/library";

interface FolderItemProps {
  folder: FolderItemType;
  expanded: boolean;
  onSelected: (href: string) => void;
  isExpanded: (folder: FolderItemType) => boolean;
}

function normalizePath(path: string) {
  const cleanPath =
    path
      .split("?")[0]
      .replace(/\/+/g, "/")
      .replace(/\/+$/, "") || "/";

  try {
    return decodeURIComponent(cleanPath);
  } catch {
    return cleanPath;
  }
}

export default function FolderItem({
  folder,
  expanded,
  onSelected,
  isExpanded,
}: FolderItemProps) {
  const pathname = usePathname();

  const Icon = folder.icon ?? Folder;
  const hasChildren = (folder.children?.length ?? 0) > 0;

  const folderPath = normalizePath(folder.href);
  const currentPath = normalizePath(pathname);

  const active = currentPath === folderPath;
  const folderName = capitalize(folder.name);

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelected(folder.href)}
        aria-label={folderName}
        aria-current={active ? "page" : undefined}
        aria-expanded={hasChildren ? expanded : undefined}
        className={[
          "group flex w-full min-w-0 items-center gap-2",
          "rounded-md px-2.5 py-2",
          "text-left text-sm font-medium",
          "transition-colors duration-150",
          "focus-visible:outline-none",
          "focus-visible:ring-2 focus-visible:ring-inset",
          "focus-visible:ring-[#002950]",
          active
            ? "bg-[#002950] text-white"
            : [
                "text-gray-700",
                "hover:bg-[#002950]/[0.06]",
                "hover:text-[#002950]",
              ].join(" "),
        ].join(" ")}
      >
        <Icon
          className={[
            "h-4 w-4 shrink-0",
            active
              ? "text-white"
              : "text-gray-500 group-hover:text-[#002950]",
          ].join(" ")}
          aria-hidden="true"
        />

        <span className="min-w-0 flex-1 truncate">
          {folderName}
        </span>

        {hasChildren && (
          expanded ? (
            <ChevronDown
              className={[
                "h-4 w-4 shrink-0",
                active ? "text-white/80" : "text-gray-400",
              ].join(" ")}
              aria-hidden="true"
            />
          ) : (
            <ChevronRight
              className={[
                "h-4 w-4 shrink-0",
                active ? "text-white/80" : "text-gray-400",
              ].join(" ")}
              aria-hidden="true"
            />
          )
        )}
      </button>

      {expanded && hasChildren && (
        <ul className="ml-3 mt-1 space-y-1 border-l border-gray-200 pl-2">
          {folder.children!.map((child) => (
            <FolderItem
              key={child.id}
              folder={child}
              expanded={isExpanded(child)}
              isExpanded={isExpanded}
              onSelected={onSelected}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
