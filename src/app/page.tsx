
import { getPublishedPortfolioProjects } from "@/services/portfolio";
import HomeClient from "./(client_pages)/home_page";

type DisplayProject = {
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

function parseCategories(category: string): string[] {
  return [
    ...new Set(
      category
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

export default async function HomePage() {
  const projects = await getPublishedPortfolioProjects();

  const displayProjects: DisplayProject[] = projects
  .filter(
    (project): project is typeof project & { id: string } =>
      project.project_id !== null,
  )
  .map((project) => ({
    id: project.id,
    name: project.title,
    category: project.project_type ?? "",
    categories: project.services ?? [],
    year: project.completion_date
      ? new Date(`${project.completion_date}T00:00:00`).getFullYear().toString()
      : "",
    location: project.municipality ?? "",
    summary: project.description ?? "",
    description: project.description ?? "",
    images: project.gallery_image_paths ?? [],
    featured: project.is_featured ?? false,
  }));

  return (
    <main>
      <HomeClient projects={displayProjects} />
    </main>
  );
}
