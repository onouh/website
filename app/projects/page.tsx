import type { Metadata } from "next";
import { PageShell, SectionHeader } from "@/components/PageChrome";
import { Reveal } from "@/components/motion";
import { ProjectGallery } from "@/components/ProjectGallery";
import { connection } from "next/server";
import { routeMetadata } from "@/content/seo";

export const metadata: Metadata = routeMetadata("/projects", {
  title: "Projects",
  description:
    "Filterable engineering work: distributed inference engines, fraud-detection platforms, production SaaS, OS kernels, compilers, FPGA processors, and ML pipelines.",
});

export default async function ProjectsPage() {
  // Render the requested filter in the initial HTML as well as on navigation.
  await connection();
  return (
    <PageShell>
      <SectionHeader index="04" label="Projects" title="What I've Built" />
      <Reveal>
        <ProjectGallery />
      </Reveal>
    </PageShell>
  );
}
