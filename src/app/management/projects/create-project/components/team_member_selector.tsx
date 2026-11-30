
"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Loader2, X } from "lucide-react";

import { createClient } from "@/app/lib/supabase/client";
import { TeamMember, SelectableTeamMember, INPUT_STYLE } from "../types";

interface TeamMemberSelectorProps {
  members: SelectableTeamMember[];
  onChange: (members: SelectableTeamMember[]) => void;
}

export function TeamMemberSelector({
  members,
  onChange,
}: TeamMemberSelectorProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);

  if (!supabaseRef.current) {
    supabaseRef.current = createClient();
  }

  const supabase = supabaseRef.current;

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const timeout = setTimeout(async () => {
      if (cancelled) return;

      setLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("profile_id,first_name,last_name,email")
          .or(
            `first_name.ilike.%${trimmed}%,last_name.ilike.%${trimmed}%,email.ilike.%${trimmed}%`,
          )
          .limit(8);

        if (cancelled) return;

        if (error) {
          console.error("Erro ao procurar utilizadores:", error.message);
          setResults([]);
          return;
        }

        setResults((data ?? []) as TeamMember[]);
      } catch (error) {
        if (!cancelled) {
          console.error("Erro ao procurar utilizadores:", error);
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query, supabase]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);

    return () => {
      document.removeEventListener("mousedown", handleClick);
    };
  }, []);

  function addMember(member: TeamMember) {
    if (members.some((item) => item.profile_id === member.profile_id)) {
      return;
    }

    onChange([...members, member]);

    setQuery("");
    setResults([]);
    setOpen(false);
  }

  function removeMember(profileId: string) {
    onChange(
      members.filter((member) => member.profile_id !== profileId),
    );
  }

  const filteredResults = results.filter(
    (user) =>
      !members.some((member) => member.profile_id === user.profile_id),
  );

  return (
    <div ref={wrapperRef} className="relative space-y-1">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

        <input
          type="search"
          name="teamMemberSearch"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Procurar utilizadores..."
          autoComplete="off"
          aria-label="Procurar membros da equipa"
          aria-expanded={open && !!query.trim()}
          aria-controls="team-member-results"
          role="combobox"
          className={`${INPUT_STYLE} pl-10`}
        />
      </div>

      {/* Dropdown results */}
      {open && query.trim() && (
        <div
          id="team-member-results"
          role="listbox"
          className="absolute left-0 top-full z-30 mt-1 max-h-64 w-full max-w-xs overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {loading ? (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              A procurar...
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="px-4 py-3 text-sm text-slate-500">
              {results.length > 0
                ? "Todos os utilizadores encontrados já foram seleccionados."
                : "Nenhum utilizador encontrado."}
            </div>
          ) : (
            filteredResults.map((user) => (
              <button
                key={user.profile_id}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => addMember(user)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B3A5C]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B3A5C]/10 text-xs font-semibold text-[#1B3A5C]">
                  {(user.first_name || "?").slice(0, 1).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800">
                    {[user.first_name, user.last_name]
                      .filter(Boolean)
                      .join(" ") || "Utilizador"}
                  </p>

                  {user.email && (
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* Selected members */}
      {members.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {members.map((member) => (
            <span
              key={member.profile_id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1B3A5C]/15 bg-[#1B3A5C]/5 px-3 py-1 text-xs font-medium text-[#1B3A5C]"
            >
              {[member.first_name, member.last_name]
                .filter(Boolean)
                .join(" ") || "Utilizador"}

              <button
                type="button"
                onClick={() => removeMember(member.profile_id)}
                aria-label={`Remover ${member.first_name} ${member.last_name}`}
                className="cursor-pointer rounded-full text-current opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3A5C]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
