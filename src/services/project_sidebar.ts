
import "server-only";

import { createClient } from "@/app/lib/supabase/server";
import type { Database } from "@/app/lib/supabase/models";

type Project = Database["public"]["Tables"]["projects"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export type ProjectSidebarData = {
  project: Project;

  members: Array<{
    profile: Profile;
    role: string | null;
  }>;

  recentFile: {
    name: string;
  } | null;
};

export async function getProjectSidebarData(
  projectId: string,
): Promise<ProjectSidebarData | null> {
  const supabase = await createClient();

  /* ------------------------------------------------------------------------ */
  /* Project                                                                  */
  /* ------------------------------------------------------------------------ */

  const {
    data: project,
    error: projectError,
  } = await supabase
    .from("projects")
    .select("*")
    .eq("project_id", projectId)
    .single();

  if (projectError || !project) {
    console.error("Failed to fetch project:", {
      projectId,
      error: projectError
        ? {
          message: projectError.message,
          details: projectError.details,
          hint: projectError.hint,
          code: projectError.code,
        }
        : null,
    });

    return null;
  }

  /* ------------------------------------------------------------------------ */
  /* Project members and recent file                                          */
  /* ------------------------------------------------------------------------ */

  const [
    {
      data: members,
      error: membersError,
    },
    {
      data: recentFile,
      error: fileError,
    },
  ] = await Promise.all([
    supabase
      .from("project_members")
      .select("profile_id, project_id, role_id")
      .eq("project_id", projectId),

    supabase
      .from("documents")
      .select("name")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (membersError) {
    console.error("Failed to fetch project members:", {
      projectId,
      error: {
        message: membersError.message,
        details: membersError.details,
        hint: membersError.hint,
        code: membersError.code,
      },
    });
  }

  if (fileError) {
    console.error("Failed to fetch recent project file:", {
      projectId,
      error: {
        message: fileError.message,
        details: fileError.details,
        hint: fileError.hint,
        code: fileError.code,
      },
    });
  }

  const projectMembers = membersError ? [] : (members ?? []);

  /* ------------------------------------------------------------------------ */
  /* Collect profile and role IDs                                             */
  /* ------------------------------------------------------------------------ */

  const profileIds = [
    ...new Set(
      projectMembers
        .map((member) => member.profile_id)
        .filter((profileId): profileId is string => profileId !== null),
    ),
  ];

  const roleIds = [
    ...new Set(
      projectMembers
        .map((member) => member.role_id)
        .filter(
          (roleId): roleId is number => roleId !== null,
        ),
    ),
  ];

  /* ------------------------------------------------------------------------ */
  /* Fetch profiles and project roles                                        */
  /* ------------------------------------------------------------------------ */

  const [
    {
      data: profiles,
      error: profilesError,
    },
    {
      data: projectRoles,
      error: rolesError,
    },
  ] = await Promise.all([
    profileIds.length > 0
      ? supabase
        .from("profiles")
        .select("*")
        .in("profile_id", profileIds)
      : Promise.resolve({
        data: [],
        error: null,
      }),

    roleIds.length > 0
      ? supabase
        .from("project_roles")
        .select("role_id, name")
        .in("role_id", roleIds)
      : Promise.resolve({
        data: [],
        error: null,
      }),
  ]);

  if (profilesError) {
    console.error("Failed to fetch project member profiles:", {
      projectId,
      error: {
        message: profilesError.message,
        details: profilesError.details,
        hint: profilesError.hint,
        code: profilesError.code,
      },
    });
  }

  if (rolesError) {
    console.error("Failed to fetch project roles:", {
      projectId,
      error: {
        message: rolesError.message,
        details: rolesError.details,
        hint: rolesError.hint,
        code: rolesError.code,
      },
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Lookup maps                                                              */
  /* ------------------------------------------------------------------------ */

  const profilesById = new Map<string, Profile>(
    (profiles ?? []).map((profile) => [
      profile.profile_id,
      profile,
    ]),
  );

  const rolesById = new Map<number, string>(
    (projectRoles ?? []).map((role) => [
      role.role_id,
      role.name,
    ]),
  );

  /* ------------------------------------------------------------------------ */
  /* Group memberships by profile                                            */
  /* ------------------------------------------------------------------------ */

  const membersByProfile = new Map<
    string,
    {
      profile: Profile;
      roles: string[];
    }
  >();

  for (const member of projectMembers) {
    if (!member.profile_id) continue;

    const profile = profilesById.get(member.profile_id);

    if (!profile) continue;

    const roleName =
      member.role_id !== null
        ? rolesById.get(member.role_id) ?? null
        : null;

    const existing = membersByProfile.get(member.profile_id);

    if (existing) {
      if (roleName && !existing.roles.includes(roleName)) {
        existing.roles.push(roleName);
      }

      continue;
    }

    membersByProfile.set(member.profile_id, {
      profile,
      roles: roleName ? [roleName] : [],
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Build sidebar members                                                    */
  /* ------------------------------------------------------------------------ */

  const sidebarMembers = Array.from(
    membersByProfile.values(),
    ({ profile, roles }) => ({
      profile,
      role: roles.length > 0 ? roles.join(" • ") : null,
    }),
  );

  /* ------------------------------------------------------------------------ */
  /* Return                                                                   */
  /* ------------------------------------------------------------------------ */

  return {
    project,
    members: sidebarMembers,
    recentFile: recentFile
      ? {
        name: recentFile.name,
      }
      : null,
  };
}
