
"use server";

import { createClient } from "@/app/lib/supabase/server";

interface GetDocumentSignedUrlInput {
  projectId: string;
  filePath: string;
  fileName: string;
  mode: "preview" | "download";
}

export async function getDocumentSignedUrl({
  projectId,
  filePath,
  fileName,
  mode,
}: GetDocumentSignedUrlInput) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false as const,
        error: "Sessão inválida. Inicie sessão novamente.",
      };
    }

    // Ensure the file belongs to the requested project.
    const pathSegments = filePath.split("/");

    if (
      !projectId ||
      !filePath ||
      pathSegments.length < 3 ||
      pathSegments[0] !== projectId
    ) {
      return {
        success: false as const,
        error: "Caminho do documento inválido.",
      };
    }

    // Validate project membership through the existing
    // SECURITY DEFINER database function.
    const { data: canAccess, error: accessError } =
      await supabase.rpc("can_access_project_document_storage", {
        p_name: filePath,
      });

    if (accessError || !canAccess) {
      return {
        success: false as const,
        error: "Não tem permissão para aceder a este documento.",
      };
    }

    // Retrieve the authenticated user's role.
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role_id")
      .eq("profile_id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return {
        success: false as const,
        error: "Não foi possível verificar as suas permissões.",
      };
    }

    const isAdmin = profile.role_id === 1;

    // Only administrators can download project documents.
    if (mode === "download" && !isAdmin) {
      return {
        success: false as const,
        error: "Apenas administradores podem descarregar documentos.",
      };
    }

    const { data, error: storageError } = await supabase.storage
      .from("project_documents")
      .createSignedUrl(
        filePath,
        60,
        mode === "download" ? { download: fileName } : undefined,
      );

    if (storageError || !data?.signedUrl) {
      return {
        success: false as const,
        error: "Não foi possível gerar o acesso ao documento.",
      };
    }

    return {
      success: true as const,
      url: data.signedUrl,
      canDownload: isAdmin,
    };
  } catch {
    return {
      success: false as const,
      error: "Ocorreu um erro ao processar o documento.",
    };
  }
}
