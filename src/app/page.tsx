
import { getPublishedPortfolioProjects } from "@/services/portfolio";
import HomeClient from "./(client_pages)/home_page";

export type DisplayProject = {
  id: string;
  name: string;
  category: string;
  categories: string[];
  year: string;
  location: string;
  summary: string;
  description: string;
  images: string[];
  featured: boolean;
};

function getProjectImages(
  coverImage: string | null,
  galleryImages: string[] | null,
): string[] {
  return [
    ...new Set(
      [coverImage, ...(galleryImages ?? [])].filter(
        (image): image is string =>
          typeof image === "string" && image.trim().length > 0,
      ).map((image) => image.trim()),
    ),
  ];
}

export default async function HomePage() {
  const projects = await getPublishedPortfolioProjects();

  const displayProjects: DisplayProject[] = projects
    .filter(
      (project) =>
        typeof project.portfolio_project_id === "string" &&
        project.portfolio_project_id.length > 0,
    )
    .map((project) => ({
      id: project.portfolio_project_id,
      name: project.title,
      category: project.project_type ?? "",
      categories: project.services ?? [],
      year: project.completion_date
        ? new Date(
            `${project.completion_date}T00:00:00`,
          ).getFullYear().toString()
        : "",
      location: project.municipality ?? "",
      summary: project.summary ?? "",
      description: project.description ?? "",
      images: getProjectImages(
        project.cover_image_path,
        project.gallery_image_paths,
      ),
      featured: project.is_featured ?? false,
    }))
    .sort((a, b) => {
      if (a.featured !== b.featured) {
        return Number(b.featured) - Number(a.featured);
      }

      return (Number(b.year) || 0) - (Number(a.year) || 0);
    });

  return (
    <main>
      <HomeClient projects={displayProjects} />
    </main>
  );
}
