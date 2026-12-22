import { useLayoutEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "../lib/gsap";
import SectionHeading from "../components/ui/SectionHeading";
import Tag from "../components/ui/Tag";
import { experience } from "../data/portfolio";

export default function Experience() {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // Timeline rail fills as you scroll through the section
      gsap.fromTo(
        ".xp-rail-fill",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: ".xp-list", start: "top 70%", end: "bottom 60%", scrub: true },
        }
      );
      gsap.utils.toArray(".xp-item").forEach((el) => {
        gsap.from(el, {
          x: 40,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="experience" ref={root} className="overflow-x-clip py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="02"
          eyebrow="Experience"
          title="Where I've been building."
          description="From React internships to shipping production sites for international clients."
        />

        <ol className="xp-list relative ml-2 sm:ml-4">
          <span aria-hidden="true" className="absolute left-0 top-2 h-[calc(100%-1rem)] w-[3px] bg-ink/15" />
          <span
            aria-hidden="true"
            className="xp-rail-fill absolute left-0 top-2 h-[calc(100%-1rem)] w-[3px] origin-top bg-ink"
          />
          {experience.map((job) => (
            <li key={job.role + job.period} className="xp-item relative pb-12 pl-8 last:pb-0 sm:pl-12">
              <span
                aria-hidden="true"
                className={`absolute -left-[6.5px] top-2 h-4 w-4 rounded-full border-[2.5px] border-ink ${
                  job.current ? "animate-pulse-dot bg-lime" : "bg-paper-2"
                }`}
              />
              <div className="card press p-6 sm:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ink">
                    {job.role} <span className="text-violet">@ {job.company}</span>
                  </h3>
                  <p className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="sticker bg-yellow">{job.period}</span>
                    {job.current && <span className="sticker bg-lime">Now</span>}
                  </p>
                </div>
                <p className="mt-2 font-mono text-xs uppercase text-muted">{job.location}</p>
                <ul className="mt-5 space-y-2.5">
                  {job.points.map((p) => (
                    <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-ink" />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap gap-2">
                  {job.stack.map((s, i) => (
                    <Tag key={s} name={s} index={i} />
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
