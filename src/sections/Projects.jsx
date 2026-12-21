import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TbArrowUpRight, TbBrandGithub } from "react-icons/tb";
import SectionHeading from "../components/ui/SectionHeading";
import { projectFilters, projects } from "../data/portfolio";

const CAT_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint", "bg-orange"];

/** 12-point starburst "sticker" (decorative; the featured state is also exposed as sr-only text). */
function Starburst() {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 26 : 40;
    const a = (Math.PI / 12) * i - Math.PI / 2;
    return `${(44 + r * Math.cos(a)).toFixed(1)},${(44 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <span className="pointer-events-none absolute right-3 top-3 z-10 rotate-12">
      <svg aria-hidden="true" viewBox="0 0 88 88" className="h-16 w-16">
        <polygon points={pts} className="fill-yellow stroke-ink" strokeWidth="2.5" strokeLinejoin="round" />
        <text x="44" y="49" textAnchor="middle" className="fill-ink font-mono text-[15px] font-bold">
          HOT
        </text>
      </svg>
      <span className="sr-only">Featured project</span>
    </span>
  );
}

function ProjectCard({ p, index }) {
  // Cursor-following spotlight via CSS variables (no re-renders)
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3 }}
      onMouseMove={onMove}
      className="group card press relative flex flex-col overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: "radial-gradient(400px circle at var(--mx) var(--my), rgba(255,210,63,0.18), transparent 40%)" }}
      />
      <div className="relative overflow-hidden border-b-[2.5px] border-ink">
        <img
          src={p.image}
          alt={`${p.name} screenshot`}
          loading="lazy"
          width="1200"
          height="540"
          className="aspect-[16/9] w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
        />
        {p.featured && (
          <Starburst />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-ink">{p.name}</h3>
          <span className={`sticker shrink-0 ${CAT_FILLS[index % CAT_FILLS.length]}`}>{p.category}</span>
        </div>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{p.description}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {p.tags.map((t) => (
            <span key={t} className="font-mono text-[11px] font-bold text-violet">
              #{t.replace(/\s+/g, "")}
            </span>
          ))}
        </div>
        <div className="relative z-20 mt-5 flex items-center gap-4 text-sm">
          <a
            href={p.live}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-ink underline decoration-2 underline-offset-4 hover:decoration-violet"
          >
            Live demo <TbArrowUpRight />
          </a>
          {p.repo && (
            <a
              href={p.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-ink-soft hover:text-ink"
            >
              <TbBrandGithub /> Code
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? projects : projects.filter((p) => p.category === filter);

  return (
    <section id="projects" className="py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="04"
          eyebrow="Personal projects"
          title="Playground & experiments."
          description="Motion-heavy builds, hackathon entries and the small apps where I learned the fundamentals."
        />

        <div role="tablist" aria-label="Filter projects" className="mb-10 flex flex-wrap gap-2">
          {projectFilters.map((f) => {
            const count = f === "All" ? projects.length : projects.filter((p) => p.category === f).length;
            return (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`brutal-sm relative isolate rounded-md px-4 py-2 font-mono text-xs font-bold uppercase ${
                  filter === f ? "text-white" : "bg-paper-2 text-ink"
                }`}
              >
                {filter === f && (
                  <motion.span layoutId="filter-pill" className="absolute inset-0 -z-10 rounded-[4px] bg-ink" />
                )}
                {f} <span className="ml-1 font-mono text-xs">{count}</span>
              </button>
            );
          })}
        </div>

        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {visible.map((p) => (
              <ProjectCard key={p.name} p={p} index={projectFilters.indexOf(p.category)} />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
