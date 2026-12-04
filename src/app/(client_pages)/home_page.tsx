
"use client";

import Link from "next/link";

import Nav from "./components/nav";
import Hero from "./components/hero_section";
import Footer from "./components/footer";
import About from "./components/about";
import WhyUs from "./components/why_us";
import ServicesSection from "./components/service_component";
import BriefingSection from "./components/briefing_section";
import ProjectsShowcase from "./components/projects";
import Contact from "./components/contact_page";
import SolutionsSection from "./components/solutions_section";

import { services } from "./components/servicesData";

import "../globals.css";
import "../styles.css";
import "../admin.css";

interface HomeProject {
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
}

interface HomeClientProps {
  projects: HomeProject[];
}

const ROUTES = {
  about: "/about",
  services: "/services",
  projects: "/projects",
  contact: "/contact",
};

const FEATURED_COUNT = 8;

export default function HomeClient({
  projects,
}: HomeClientProps) {
  const featuredProjects = projects.slice(0, FEATURED_COUNT);

  return (
    <>
      <Link
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:text-navy"
      >
        Saltar para o conteúdo
      </Link>

      <Nav />

      <main id="main">
        <Hero />

        <About />

        <ServicesSection
          services={services}
          Routes={ROUTES}
        />

        <SolutionsSection />

        <WhyUs />

        <BriefingSection />

        <ProjectsShowcase projects={featuredProjects} />

        <section
          id="contacto"
          className="scroll-mt-24 border-t border-line"
        >
          <Contact />
        </section>
      </main>

      <Footer />
    </>
  );
}
