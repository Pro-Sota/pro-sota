
import { createClient } from "@/app/lib/supabase/client";
import type {
  AuthChangeEvent,
  Session,
} from "@supabase/supabase-js";

import type { Database } from "@/app/lib/supabase/models";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export type CreateProfileInput = Pick<
  ProfileInsert,
  "first_name" | "last_name"
> &
  Partial<
    Pick<
      ProfileInsert,
      | "email"
      | "phone_number"
      | "dob"
      | "nationality"
      | "profile_picture"
      | "department"
      | "job_title"
      | "bio"
    >
  >;

export type UpdateProfileInput = Partial<
  Pick<
    ProfileUpdate,
    | "first_name"
    | "last_name"
    | "phone_number"
    | "dob"
    | "nationality"
    | "profile_picture"
    | "department"
    | "job_title"
    | "bio"
  >
>;

/* -------------------------------------------------------------------------- */
/* Authentication                                                             */
/* -------------------------------------------------------------------------- */

export async function signIn(
  email: string,
  password: string
) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("Sign in error:", error);
    throw error;
  }

  return data;
}

export async function signUp(
  email: string,
  password: string
) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    console.error("Sign up error:", error);
    throw error;
  }

  if (!data.user) {
    throw new Error("O utilizador não foi criado.");
  }

  return data;
}

/* -------------------------------------------------------------------------- */
/* Profile creation                                                           */
/* -------------------------------------------------------------------------- */

export async function createProfileForUser(
  userId: string,
  profile: CreateProfileInput
): Promise<ProfileRow> {
  const supabase = createClient();

  const payload: ProfileInsert = {
    profile_id: userId,
    first_name: profile.first_name,
    last_name: profile.last_name,
    email: profile.email ?? null,
    phone_number: profile.phone_number ?? null,
    dob: profile.dob ?? null,
    nationality: profile.nationality ?? null,
    profile_picture: profile.profile_picture ?? null,
    department: profile.department ?? null,
    job_title: profile.job_title ?? null,
    bio: profile.bio ?? null,
  };

  const { data, error } = await supabase
    .from("profiles")
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error("Create profile database error:", error);
    throw error;
  }

  return data;
}

export async function createProfile(
  profile: CreateProfileInput
): Promise<ProfileRow> {
  const supabase = createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw userError;
  }

  if (!user) {
    throw new Error("Nenhum utilizador autenticado.");
  }

  return createProfileForUser(user.id, {
    ...profile,
    email: user.email ?? profile.email ?? null,
  });
}

/* -------------------------------------------------------------------------- */
/* Profile picture                                                            */
/* -------------------------------------------------------------------------- */

export async function uploadProfilePicture(
  file: File,
  profileId: string
): Promise<string> {
  const supabase = createClient();

  if (!file.type.startsWith("image/")) {
    throw new Error("O ficheiro deve ser uma imagem.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `${profileId}/profile.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("profile-pictures")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    console.error("Profile picture upload error:", uploadError);
    throw uploadError;
  }

  const { data } = supabase.storage
    .from("profile-pictures")
    .getPublicUrl(filePath);

  return data.publicUrl;
}

/* -------------------------------------------------------------------------- */
/* Profile updates                                                            */
/* -------------------------------------------------------------------------- */

export async function updateProfile(
  profile: UpdateProfileInput
): Promise<ProfileRow> {
  const supabase = createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw userError;
  }

  if (!user) {
    throw new Error("Nenhum utilizador autenticado.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(profile)
    .eq("profile_id", user.id)
    .select()
    .single();

  if (error) {
    console.error("Update profile error:", error);
    throw error;
  }

  return data;
}

export async function updateUserProfile(
  metadata: Record<string, unknown>
) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.updateUser({
    data: metadata,
  });

  if (error) {
    console.error("Update user profile error:", error);
    throw error;
  }

  return data;
}

/* -------------------------------------------------------------------------- */
/* Sign out                                                                   */
/* -------------------------------------------------------------------------- */

export async function signOut(): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Sign out error:", error);
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/* Current user and session                                                   */
/* -------------------------------------------------------------------------- */

export async function getCurrentUser() {
  const supabase = createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.error("Get current user error:", error);
    throw error;
  }

  return user;
}

export async function getSession(): Promise<{
  session: Session | null;
}> {
  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.error("Get session error:", error);
    throw error;
  }

  return { session };
}

/* -------------------------------------------------------------------------- */
/* Password                                                                   */
/* -------------------------------------------------------------------------- */

export async function resetPassword(
  email: string
): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) {
    console.error("Reset password error:", error);
    throw error;
  }
}

export async function updatePassword(
  password: string
) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.updateUser({
    password,
  });

  if (error) {
    console.error("Update password error:", error);
    throw error;
  }

  return data;
}

/* -------------------------------------------------------------------------- */
/* Account deletion                                                           */
/* -------------------------------------------------------------------------- */

export async function deleteAccount(): Promise<never> {
  const supabase = createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  if (!user) {
    throw new Error("Nenhum utilizador autenticado.");
  }

  throw new Error(
    "A eliminação de uma conta Auth requer uma operação administrativa no servidor."
  );
}

/* -------------------------------------------------------------------------- */
/* Authentication state                                                      */
/* -------------------------------------------------------------------------- */

export async function isAuthenticated(): Promise<boolean> {
  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.error("Auth check error:", error);
    throw error;
  }

  return session !== null;
}

export function onAuthStateChange(
  callback: (
    event: AuthChangeEvent,
    session: Session | null
  ) => void
) {
  const supabase = createClient();

  return supabase.auth.onAuthStateChange(callback);
}

/* -------------------------------------------------------------------------- */
/* Profile retrieval                                                          */
/* -------------------------------------------------------------------------- */

export async function getProfileById(
  profileId: string
): Promise<ProfileRow> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("profile_id", profileId)
    .single();

  if (error) {
    console.error("Get profile error:", error);
    throw error;
  }

  return data;
}
