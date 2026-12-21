import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TbArrowDown, TbArrowUpRight, TbCopy, TbDownload, TbMapPin } from "react-icons/tb";
import { gsap, prefersReducedMotion } from "../lib/gsap";
import { profile, stats } from "../data/portfolio";
import Counter from "../components/ui/Counter";
import { useToast } from "../components/ui/Toast";
import { copyEmail } from "../lib/copyEmail";

const STAT_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint"];

/** Small hand-drawn arrow used to connect sticky notes to the name box (decorative). */
function HandArrow({ className = "", d }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 40" fill="none" className={`pointer-events-none absolute ${className}`}>
      <path d={d} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RoleRotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = setInterval(() => setI((n) => (n + 1) % profile.roles.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="relative inline-flex h-[1.3em] overflow-hidden align-bottom">
      <AnimatePresence mode="wait">
        <motion.span
          key={profile.roles[i]}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-gradient whitespace-nowrap"
        >
          {profile.roles[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Hero() {
  const root = useRef(null);
  const toast = useToast();

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".hero-badge", { y: 20, opacity: 0, duration: 0.6 })
        .from(".hero-char", { yPercent: 110, opacity: 0, rotate: 6, stagger: 0.035, duration: 0.9 }, "-=0.2")
        .from(".hero-fade", { y: 24, opacity: 0, stagger: 0.1, duration: 0.8 }, "-=0.5")
        .from(".hero-stat", { y: 20, opacity: 0, stagger: 0.08, duration: 0.6 }, "-=0.4");
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="top"
      className="relative flex min-h-[100svh] items-center overflow-hidden bg-paper pb-16 pt-28"
    >
      <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 -z-10" />

      <div className="container-x relative">
        {profile.availability.open && (
          <p className="hero-badge sticker mb-8 bg-paper-2 py-1.5 normal-case tracking-normal">
            <span className="h-2.5 w-2.5 animate-pulse-dot rounded-full border-2 border-ink bg-lime" />
            {profile.availability.label}
            <span aria-hidden="true">|</span>
            <TbMapPin aria-hidden="true" /> {profile.location.split(",")[0]}, IN
          </p>
        )}

        <p aria-hidden="true" className="pointer-events-none mb-1 ml-1 font-hand text-xl text-ink-soft sm:text-2xl">
          my name is
        </p>

        {/* Name box: rotation + outline live on this wrapper, never on the animated .hero-char spans */}
        <div className="relative mb-6 inline-block -rotate-1 rounded-lg border-[2.5px] border-orange bg-paper-2/60 px-3 pt-2 sm:px-5">
          <h1 className="font-display text-[clamp(2.5rem,8vw,6.75rem)] font-black uppercase leading-[0.95] tracking-tight text-ink">
            <span className="sr-only">{profile.name}</span>
            <span aria-hidden="true" className="block overflow-hidden pb-2">
              {profile.name.split("").map((c, i) => (
                <span key={i} className="hero-char inline-block whitespace-pre">
                  {c}
                </span>
              ))}
              <span className="hero-char inline-block text-violet">.</span>
            </span>
          </h1>

          {/* Sticky notes (md+, decorative) */}
          <div aria-hidden="true" className="pointer-events-none hidden md:block">
            <span className="absolute -top-6 right-2 rotate-3">
              <span className="sticker bg-lime">{profile.role}</span>
            </span>
            <HandArrow className="-top-8 left-[calc(44%-3.25rem)] hidden h-8 w-12 text-ink lg:block" d="M4 4c14 2 30 10 40 26M44 30l2-11M44 30l-10-5" />
            <span className="absolute -top-7 left-[44%] hidden -rotate-[5deg] lg:block">
              <span className="sticker bg-mint">Clients: USA · Norway</span>
            </span>
            <span className="absolute -bottom-6 right-6 -rotate-3">
              <span className="sticker bg-yellow">{profile.location.split(",")[0]}</span>
            </span>
            <HandArrow className="-bottom-8 right-[8.5rem] h-7 w-12 text-ink" d="M58 34C42 34 26 26 16 8M16 8l-1 11M16 8l10 5" />
          </div>
        </div>

        <p className="hero-fade mt-2 font-display text-base font-extrabold uppercase tracking-tight text-ink sm:text-2xl lg:text-4xl">
          <RoleRotator />
        </p>

        <p className="hero-fade mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
          {profile.headline}
        </p>

        <div className="hero-fade mt-10 flex flex-wrap items-center gap-4">
          <a
            href="#work"
            className="group press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-lime px-6 py-3 font-mono text-sm font-bold uppercase tracking-wide text-ink shadow-brutal"
          >
            View my work
            <TbArrowUpRight className="transition-transform group-hover:rotate-45" />
          </a>
          <a
            href={profile.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-paper-2 px-6 py-3 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
          >
            <TbDownload /> Resume
          </a>
          <button
            onClick={() => copyEmail(toast)}
            className="inline-flex items-center gap-2 break-all px-1 py-3 text-left font-mono text-sm text-ink underline decoration-violet decoration-2 underline-offset-4"
          >
            <TbCopy className="shrink-0" /> {profile.email}
          </button>
        </div>

        <dl className="mt-14 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`hero-stat brutal-sm rounded-lg p-4 ${STAT_FILLS[i % STAT_FILLS.length]}`}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-3xl font-black text-ink sm:text-4xl">
                <Counter value={s.value} suffix={s.suffix} />
              </dd>
              <dd className="mt-1 font-mono text-[11px] uppercase leading-snug text-ink">{s.label}</dd>
            </div>
          ))}
        </dl>

        {/* Polaroid (xl+, decorative) */}
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-10 hidden xl:block">
          <div className="relative rotate-3 rounded-sm border-[2.5px] border-ink bg-white p-3 pb-10 shadow-brutal">
            <span className="tape -top-3 left-1/2 -ml-[42px] -rotate-2" />
            {profile.photo ? (
              <img src={profile.photo} alt="" className="h-48 w-44 border-2 border-ink object-cover" />
            ) : (
              <div className="grid h-48 w-44 place-items-center border-2 border-ink bg-violet">
                <span className="font-display text-7xl font-black text-white">PP</span>
              </div>
            )}
            <p className="absolute inset-x-0 bottom-2 text-center font-hand text-xl text-ink">sweats the details</p>
          </div>
        </div>
      </div>

      <a
        href="#about"
        aria-label="Scroll to about section"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-ink sm:flex"
      >
        scroll
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <TbArrowDown />
        </motion.span>
      </a>
    </section>
  );
}
