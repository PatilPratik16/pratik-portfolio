import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { TbArrowLeft, TbArrowRight, TbExternalLink } from "react-icons/tb";
import Reveal from "../components/ui/Reveal";
import Tag from "../components/ui/Tag";
import WorkVisual from "../components/ui/WorkVisual";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { clientWork } from "../data/portfolio";

const META_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint"];

export default function CaseStudy() {
  const { slug } = useParams();
  const idx = clientWork.findIndex((w) => w.slug === slug);
  const work = clientWork[idx];
  const next = clientWork[(idx + 1) % clientWork.length];
  useDocumentTitle(work ? `${work.name} case study` : "Not found");

  useEffect(() => window.scrollTo(0, 0), [slug]);

  if (!work) return <Navigate to="/404" replace />;

  const meta = [
    { k: "Client", v: work.client },
    { k: "Role", v: work.role },
    { k: "Year", v: work.year },
    { k: "Status", v: work.status || "Live" },
  ];

  return (
    <article className="pb-24 pt-28 sm:pt-36">
      <div className="container-x">
        <Link to="/#work" className="sticker press bg-paper-2 py-1.5 text-xs">
          <TbArrowLeft /> All work
        </Link>

        <Reveal className="mt-8">
          <p>
            <span className="inline-block -rotate-2">
              <span className="sticker bg-pink">Case study · {work.country}</span>
            </span>
          </p>
          <h1 className="mt-5 font-display text-[clamp(2rem,10vw,4.5rem)] font-black uppercase leading-[0.95] tracking-tight text-ink [overflow-wrap:anywhere]">{work.name}</h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ink-soft sm:text-xl">{work.summary}</p>
          <a
            href={work.url}
            target="_blank"
            rel="noopener noreferrer"
            className="press mt-8 inline-flex max-w-full items-center gap-2 break-all rounded-lg border-[2.5px] border-ink bg-lime px-6 py-3 font-mono text-sm font-bold uppercase tracking-wide text-ink shadow-brutal"
          >
            Visit {work.url.replace(/^https?:\/\//, "")} <TbExternalLink />
          </a>
        </Reveal>

        <Reveal className="mt-14">
          <WorkVisual work={work} />
        </Reveal>

        <dl className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {meta.map((m, i) => (
            <div key={m.k} className={`brutal-sm rounded-lg p-4 ${META_FILLS[i % META_FILLS.length]}`}>
              <dt className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">{m.k}</dt>
              <dd className="mt-1.5 text-sm font-medium text-ink">{m.v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid gap-16 lg:grid-cols-[1fr_2fr]">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ink">The challenge</h2>
          <p className="text-lg leading-relaxed text-ink-soft">{work.challenge}</p>

          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ink">What I did</h2>
          <ul className="space-y-4">
            {work.approach.map((a, i) => (
              <Reveal as="li" key={a} delay={i * 0.05} className="flex items-start gap-4 text-lg leading-relaxed text-ink-soft">
                <span className="sticker mt-1 shrink-0 bg-yellow">0{i + 1}</span>
                {a}
              </Reveal>
            ))}
          </ul>

          {work.results.length > 0 && (
            <>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ink">Results</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {work.results.map((r) => (
                  <li key={r} className="card press p-5 text-ink">
                    {r}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ink">Stack</h2>
          <div className="flex flex-wrap gap-2">
            {work.stack.map((s) => (
              <Tag key={s} name={s} />
            ))}
          </div>
        </div>

        {next && next.slug !== work.slug && (
          <Link
            to={`/work/${next.slug}`}
            className="group card press mt-24 flex items-center justify-between gap-4 bg-violet p-8 text-white"
          >
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-white">Next case study</p>
              <p className="mt-2 font-display text-3xl font-black uppercase tracking-tight text-white">{next.name}</p>
            </div>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-lime text-2xl text-ink">
              <TbArrowRight className="transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        )}
      </div>
    </article>
  );
}
