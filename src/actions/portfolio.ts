
"use server";

import { revalidatePath } from "next/cache";

import {
  createPortfolioProject,
  uploadPortfolioImage,
  deletePortfolioImage,
  type PortfolioProjectInput,
} from "@/services/portfolio";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type ActionSuccess<T> = {
  success: true;
  data: T;
};

type ActionError = {
  success: false;
  error: string;
};

type ActionResult<T = void> = ActionSuccess<T> | ActionError;

const PORTFOLIO_STATUSES = ["draft", "published", "archived"] as const;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function normalizeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* -------------------------------------------------------------------------- */
/* Upload portfolio image                                                     */
/* -------------------------------------------------------------------------- */

export async function uploadPortfolioImageAction(
  formData: FormData,
): Promise<ActionResult<Awaited<ReturnType<typeof uploadPortfolioImage>>>> {
  try {
    const file = formData.get("file");
    const folder = formData.get("folder");

    if (!(file instanceof File) || file.size === 0) {
      throw new Error("Seleccione uma imagem válida.");
    }

    const result = await uploadPortfolioImage(
      file,
      typeof folder === "string" && folder.trim()
        ? folder.trim()
        : "projects",
    );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(
        error,
        "Não foi possível carregar a imagem.",
      ),
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Delete portfolio image                                                     */
/* -------------------------------------------------------------------------- */

export async function deletePortfolioImageAction(
  path: string,
): Promise<ActionResult> {
  try {
    if (!path?.trim()) {
      throw new Error("O caminho da imagem é inválido.");
    }

    await deletePortfolioImage(path);

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: getErrorMessage(
        error,
        "Não foi possível remover a imagem.",
      ),
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Create portfolio project                                                   */
/* -------------------------------------------------------------------------- */

export async function createPortfolioProjectAction(
  input: PortfolioProjectInput,
): Promise<ActionResult<Awaited<ReturnType<typeof createPortfolioProject>>>> {
  try {
    if (!input || typeof input !== "object") {
      throw new Error("Os dados do projecto são inválidos.");
    }

    if (!input.title?.trim()) {
      throw new Error("O nome do projecto é obrigatório.");
    }

    if (!input.slug?.trim()) {
      throw new Error("O endereço do projecto é obrigatório.");
    }

    if (!input.project_type?.trim()) {
      throw new Error("Seleccione uma categoria.");
    }

    if (!Array.isArray(input.services) || input.services.length === 0) {
      throw new Error("Seleccione pelo menos uma especialidade.");
    }

    if (
      !PORTFOLIO_STATUSES.includes(
        input.status as (typeof PORTFOLIO_STATUSES)[number],
      )
    ) {
      throw new Error("Estado de publicação inválido.");
    }

    if (
      !Array.isArray(input.gallery_image_paths) ||
      input.gallery_image_paths.length > 20
    ) {
      throw new Error("O limite é de 20 imagens por projecto.");
    }

    const slug = normalizeSlug(input.slug);

    if (!slug) {
      throw new Error("O endereço do projecto é inválido.");
    }

    const result = await createPortfolioProject({
      ...input,
      title: input.title.trim(),
      project_type: input.project_type.trim(),
      slug,
    });

    revalidatePath("/management/portfolio");
    revalidatePath("/portfolio");
    revalidatePath(`/portfolio/${slug}`);

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error("createPortfolioProjectAction:", error);

    return {
      success: false,
      error: getErrorMessage(
        error,
        "Não foi possível criar o projecto.",
      ),
    };
  }
}
