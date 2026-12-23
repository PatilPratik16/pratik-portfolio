import { useState } from "react";
import { motion } from "framer-motion";
import { TbBrandGithub, TbExternalLink } from "react-icons/tb";
import CardStack from "../ui/CardStack";
import Tag from "../ui/Tag";
import WorkVisual from "../ui/WorkVisual";
import { projectFilters, projects } from "../../data/portfolio";

/** Strip and tab colours, picked by a project's place in the full list so it keeps its colour under any filter. */
const STRIP_FILLS = ["bg-lime", "bg-pink", "bg-mint", "bg-orange"];
const CAT_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint", "bg-orange"];

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const domain = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** 12-point starburst "sticker" (decorative; the featured state is also exposed as sr-only text). */
function Starburst() {
  const pts = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 26 : 40;
    const a = (Math.PI / 12) * i - Math.PI / 2;
    return `${(44 + r * Math.cos(a)).toFixed(1)},${(44 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <span className="pointer-events-none absolute -right-3 -top-5 z-20 rotate-12">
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

/** Personal learning builds and experiments: category filters on top of an auto-playing card stack. */
export default function PersonalProjects() {
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? projects : projects.filter((p) => p.category === filter);

  return (
    <>
      <div role="group" aria-label="Filter projects by category" className="mb-10 flex flex-wrap gap-2">
        {projectFilters.map((f) => {
          const count = f === "All" ? projects.length : projects.filter((p) => p.category === f).length;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`brutal-sm relative isolate rounded-md px-4 py-2 font-mono text-xs font-bold uppercase ${
                filter === f ? "text-on-inverse" : "bg-paper-2 text-ink"
              }`}
            >
              {filter === f && (
                <motion.span layoutId="filter-pill" className="absolute inset-0 -z-10 rounded-[4px] bg-inverse" />
              )}
              {f} <span className="ml-1 font-mono text-xs">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Keyed by filter: a new filter starts a fresh stack on its first project. */}
      <CardStack
        key={filter}
        items={visible}
        label="Personal projects"
        noun="project"
        getKey={(p) => slug(p.name)}
        getName={(p) => p.name}
        getAccent={(p) => STRIP_FILLS[projects.indexOf(p) % STRIP_FILLS.length]}
        getStripMeta={(p, side) => (side === "above" ? domain(p.live) : p.category)}
        renderOpen={({ item: p, index, dark, titleId }) => (
          <>
            <div className={`relative ${index % 2 ? "lg:order-2" : ""}`}>
              <WorkVisual work={{ name: p.name, url: p.live, image: p.image }} />
              {p.featured && <Starburst />}
            </div>
            <div>
              <p className="flex flex-wrap items-center gap-2">
                <span className={`sticker ${dark ? "bg-blue text-white" : "bg-pink text-ink"}`}>
                  ✦ PROJECT {String(index + 1).padStart(2, "0")}
                </span>
                <span className={`sticker ${CAT_FILLS[projectFilters.indexOf(p.category) % CAT_FILLS.length]}`}>
                  {p.category}
                </span>
              </p>
              <h3
                id={titleId}
                className={`mt-4 font-display text-2xl font-black uppercase tracking-tight [overflow-wrap:anywhere] sm:text-4xl ${
                  dark ? "text-on-inverse" : "text-ink"
                }`}
              >
                {p.name}
              </h3>
              <p className={`mt-5 leading-relaxed ${dark ? "text-on-inverse/80" : "text-ink-soft"}`}>{p.description}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {p.tags.map((t) => (
                  <Tag key={t} name={t} />
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  href={p.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-paper-2 px-5 py-2.5 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
                >
                  Live demo <TbExternalLink />
                </a>
                {p.repo && (
                  <a
                    href={p.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-lime px-5 py-2.5 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
                  >
                    <TbBrandGithub /> Code
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      />
    </>
  );
}
