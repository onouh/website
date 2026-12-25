"use client";

import { useReducedMotion } from "@/components/useMediaQuery";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectFilters } from "@/components/ProjectFilters";
import { filterProjects, projectFilters, projects } from "@/content/projects";
import type { ProjectFilterId } from "@/content/types";

/** Label for the aria-live announcement — chips show short ids ("OS",
 * "ML"), the live region speaks the full filter label. */
const FILTER_LABELS: Record<ProjectFilterId | "all", string> = {
  all: "All projects",
  os: "Operating systems",
  compilers: "Compilers",
  fpga: "FPGA",
  systems: "Systems",
  ml: "Machine learning",
  software: "Software",
};

/** Spring for the grid's layout morph — cards glide to their new slot with
 * a whisper of overshoot (visible life, never a rattle). */
const SPRING_LAYOUT = { type: "spring", stiffness: 320, damping: 32 } as const;

/** Enter/exit: short rise, decelerating — same vocabulary as the site's
 * Reveal primitives. Exits are quicker so the grid never feels laggy. */
const ENTER = {
  opacity: 1,
  y: 0,
  scale: 1,
  transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] as const },
};
const EXIT = {
  opacity: 0,
  y: -10,
  scale: 0.97,
  transition: { duration: 0.22, ease: "easeIn" as const },
};

export function ProjectGallery() {
  const reduced = useReducedMotion();
  const filter = useSearchParams().get("filter");
  const active = projectFilters.find(({ id }) => id === filter)?.id ?? "all";
  const list = filterProjects(active);
  const chips = <ProjectFilters active={active} />;

  /** Result count announced on every filter change (and on mount, harmlessly
   * — SRs ignore the initial value of a live region that renders with the
   * page). Polite: this is secondary info, never an interruption. */
  const announcement = `Showing ${list.length} of ${projects.length} projects — ${FILTER_LABELS[active]}`;

  if (reduced) {
    // Reduced motion: content swaps in place, no transform/opacity work.
    return (
      <>
        {chips}
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
        {list.length === 0 ? (
          <EmptyState filterLabel={FILTER_LABELS[active]} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {list.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {chips}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {list.length === 0 ? (
        <EmptyState filterLabel={FILTER_LABELS[active]} />
      ) : (
        <LayoutGroup>
          <motion.ul
            className="m-0 grid list-none gap-6 p-0 md:grid-cols-2"
            layout
            transition={SPRING_LAYOUT}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((project) => (
                <motion.li
                  key={project.slug}
                  layout
                  transition={SPRING_LAYOUT}
                  initial={{ opacity: 0, y: 18, scale: 0.98 }}
                  animate={ENTER}
                  exit={EXIT}
                >
                  <ProjectCard project={project} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </LayoutGroup>
      )}
    </>
  );
}

/** Designed empty state for a filter that matches nothing — must never be
 * a blank grid. Offers the escape hatch back to All. */
function EmptyState({ filterLabel }: { filterLabel: string }) {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-2)] px-6 py-16 text-center"
      role="status"
    >
      <p className="font-[family-name:var(--font-syne)] text-xl font-bold text-[var(--text)]">
        Nothing in {filterLabel} yet
      </p>
      <p className="max-w-sm text-sm text-[var(--text-mid)]">
        No projects carry this tag right now — but the shelf is always growing.
      </p>
      <Link href="/projects" className="btn btn-outline mt-2">
        Show all projects
      </Link>
    </div>
  );
}
