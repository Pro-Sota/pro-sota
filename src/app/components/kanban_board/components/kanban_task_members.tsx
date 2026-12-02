
"use client";

import { Search, X, Check } from "lucide-react";
import { useMemo, useState } from "react";

import type { TaskMember } from "../types";
import {
  getAvatarColor,
  getInitials,
} from "../utils/avatar";

type TaskMembersProps = {
  members?: TaskMember[];
  availableMembers: TaskMember[];
  onAdd: (member: TaskMember) => void;
  onRemove: (profileId: string) => void;
};

export default function TaskMembers({
  members = [],
  availableMembers = [],
  onAdd,
  onRemove,
}: TaskMembersProps) {
  const [search, setSearch] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return [];

    return availableMembers
      .filter(
        (member) =>
          !members.some(
            (selected) =>
              selected.profileId === member.profileId,
          ),
      )
      .filter((member) => {
        const name =
          `${member.firstName ?? ""} ${member.lastName ?? ""}`
            .trim()
            .toLowerCase();

        return name.includes(query);
      })
      .slice(0, 6);
  }, [availableMembers, members, search]);

  const showSuggestions =
    isFocused && search.trim().length > 0;

  function handleSelect(member: TaskMember) {
    onAdd(member);
    setSearch("");
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (
      event.key === "Enter" &&
      filteredMembers.length > 0
    ) {
      event.preventDefault();
      handleSelect(filteredMembers[0]);
    }

    if (event.key === "Escape") {
      setSearch("");
      setIsFocused(false);
    }

    if (
      event.key === "Backspace" &&
      !search &&
      members.length > 0
    ) {
      onRemove(members[members.length - 1].profileId);
    }
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Membros
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Atribua esta tarefa a um ou mais membros.
          </p>
        </div>

        <span className="text-xs font-medium text-slate-500">
          {members.length} atribuídos
        </span>
      </div>

      {/* Searchable multi-select */}
      <div className="relative">
        <div
          className={`flex min-h-[44px] flex-wrap items-center gap-2 rounded-xl border bg-white px-3 py-2 transition ${
            isFocused
              ? "border-gray-400 ring-2 ring-gray-100"
              : "border-gray-200"
          }`}
        >
          <Search
            className="h-4 w-4 shrink-0 text-gray-400"
            aria-hidden="true"
          />

          {/* Selected members */}
          {members.map((member) => {
            const name =
              `${member.firstName ?? ""} ${member.lastName ?? ""}`
                .trim();

            return (
              <span
                key={member.profileId}
                className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-1 text-xs font-medium text-slate-700"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white ${getAvatarColor()}`}
                >
                  {getInitials(
                    member.firstName,
                    member.lastName,
                  )}
                </span>

                <span className="max-w-[130px] truncate">
                  {name || "Membro"}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    onRemove(member.profileId)
                  }
                  aria-label={`Remover ${name || "membro"}`}
                  title={`Remover ${name || "membro"}`}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 transition hover:bg-white hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}

          {/* Search input */}
          <input
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showSuggestions}
            aria-controls="task-member-suggestions"
            autoComplete="off"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder={
              members.length > 0
                ? "Adicionar membro..."
                : "Pesquisar membro..."
            }
            aria-label="Pesquisar e adicionar membros"
            className="min-w-[130px] flex-1 border-0 bg-transparent py-1 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0"
          />
        </div>

        {/* Suggestions */}
        {showSuggestions && (
          <div
            id="task-member-suggestions"
            role="listbox"
            aria-label="Membros disponíveis"
            className="absolute left-0 right-0 top-full z-30 mt-2 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
          >
            {filteredMembers.length > 0 ? (
              filteredMembers.map((member) => {
                const name =
                  `${member.firstName ?? ""} ${member.lastName ?? ""}`
                    .trim();

                return (
                  <button
                    key={member.profileId}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(event) =>
                      event.preventDefault()
                    }
                    onClick={() => handleSelect(member)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${getAvatarColor()}`}
                    >
                      {getInitials(
                        member.firstName,
                        member.lastName,
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-800">
                        {name || "Membro sem nome"}
                      </span>
                    </span>

                    <Check className="h-4 w-4 shrink-0 text-gray-400" />
                  </button>
                );
              })
            ) : (
              <p className="px-4 py-4 text-center text-xs text-gray-500">
                {availableMembers.length === 0
                  ? "Nenhum membro disponível."
                  : members.length === availableMembers.length
                    ? "Todos os membros já foram atribuídos."
                    : "Nenhum membro encontrado."}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Helper */}
      <p className="text-xs text-slate-400">
        Pesquise pelo nome e seleccione os membros que pretende
        atribuir à tarefa. Pode adicionar vários.
      </p>
    </div>
  );
}
