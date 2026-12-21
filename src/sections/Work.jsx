import { Link } from "react-router-dom";
import { TbArrowUpRight, TbExternalLink } from "react-icons/tb";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import Tag from "../components/ui/Tag";
import WorkVisual from "../components/ui/WorkVisual";
import { clientWork } from "../data/portfolio";

export default function Work() {
  return (
    <section id="work" className="py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="03"
          eyebrow="Featured client work"
          title="Production sites, real users."
          description="Selected work delivered at Ciphernutz for international clients. Open a project to read the case study."
        />

        <div className="space-y-16 pt-4">
          {clientWork.map((w, i) => {
            const dark = i % 2 === 0;
            return (
              <Reveal key={w.slug}>
                <article
                  className={`group relative grid items-center gap-8 rounded-xl border-[2.5px] border-ink p-5 pt-9 shadow-brutal-lg sm:p-8 sm:pt-11 lg:grid-cols-2 ${
                    dark ? "bg-ink text-white" : "bg-yellow text-ink"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`sticker pointer-events-none absolute -top-4 left-6 rounded-b-none rounded-t-lg px-4 py-1.5 ${
                      dark ? "bg-blue text-white" : "bg-pink text-ink"
                    }`}
                  >
                    ✦ PROJECT 0{i + 1}
                  </span>
                  <Link to={`/work/${w.slug}`} className={i % 2 ? "lg:order-2" : ""} aria-label={`${w.name} case study`}>
                    <WorkVisual work={w} />
                  </Link>
                  <div>
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="sticker bg-paper-2">{w.client}</span>
                      {w.status && <span className="sticker bg-lime">{w.status}</span>}
                    </p>
                    <h3
                      className={`mt-4 font-display text-2xl font-black uppercase tracking-tight [overflow-wrap:anywhere] sm:text-4xl ${
                        dark ? "text-white" : "text-ink"
                      }`}
                    >
                      {w.name}
                    </h3>
                    <p className={`mt-2 font-mono text-xs uppercase ${dark ? "text-white/80" : "text-ink"}`}>{w.role}</p>
                    <p className={`mt-5 leading-relaxed ${dark ? "text-white/80" : "text-ink-soft"}`}>{w.summary}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {w.stack.map((s) => (
                        <Tag key={s} name={s} />
                      ))}
                    </div>
                    <div className="mt-8 flex flex-wrap gap-4">
                      <Link
                        to={`/work/${w.slug}`}
                        className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-lime px-5 py-2.5 font-mono text-sm font-bold uppercase tracking-wide text-ink shadow-brutal"
                      >
                        Read case study <TbArrowUpRight />
                      </Link>
                      <a
                        href={w.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-paper-2 px-5 py-2.5 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
                      >
                        Visit live site <TbExternalLink />
                      </a>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
