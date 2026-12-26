import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import TechIcon from "../components/ui/TechIcon";
import SkillOrbit from "../components/skills/SkillOrbit";
import { skills } from "../data/portfolio";

/** One colour per group. The violet is the lighter night-time accent, so dark text stays readable on it. */
const PALETTE = ["var(--color-lime)", "var(--color-pink)", "#9d8bff", "var(--color-yellow)", "var(--color-mint)", "var(--color-orange)"];
const TONES = skills.map((_, i) => PALETTE[i % PALETTE.length]);
const TOUR_MS = 4500;

/**
 * Toolkit console: the orbit shows one group at a time, the list always shows everything. It tours the groups by
 * itself until the visitor picks one.
 */
export default function Skills() {
  const reduce = useReducedMotion();
  const panel = useRef(null);
  const inView = useInView(panel, { amount: 0.25 });
  const [active, setActive] = useState(0);
  const [touring, setTouring] = useState(true);
  const running = inView && !reduce;

  useEffect(() => {
    if (!running || !touring) return;
    const id = setInterval(() => setActive((i) => (i + 1) % skills.length), TOUR_MS);
    return () => clearInterval(id);
  }, [running, touring]);

  const pick = (i) => {
    setTouring(false);
    setActive(i);
  };

  return (
    <section id="skills" className="py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="04"
          eyebrow="Skills & tools"
          title="My toolkit."
          description="What I use day to day, from component systems and motion to CMS modelling and the AI tools that speed it all up."
        />
        <Reveal>
          <div
            ref={panel}
            className="toolkit-console grid overflow-hidden rounded-xl border-[2.5px] border-ink lg:grid-cols-[1.2fr_1fr]"
          >
            <div className="console-line flex min-w-0 flex-col border-b-2 lg:border-b-0 lg:border-r-2">
              <div
                className="toolkit-title console-line flex h-14 items-center border-b-2 px-5"
                style={{ "--tone": TONES[active] }}
              >
                <p aria-hidden="true" className="font-pixel text-sm sm:text-base">
                  {skills[active].group}
                </p>
              </div>
              <SkillOrbit groups={skills} tones={TONES} active={active} spinning={running} still={reduce} />
            </div>

            <ul className="flex min-w-0 flex-col divide-y-2">
              {skills.map((g, i) => (
                <li
                  key={g.group}
                  onPointerMove={(e) => e.pointerType === "mouse" && (i !== active || touring) && pick(i)}
                  className="toolkit-row console-line relative flex flex-1 flex-col justify-center px-5 py-4 sm:px-6"
                  data-open={i === active || undefined}
                  style={{ "--tone": TONES[i] }}
                >
                  <h3>
                    <button
                      type="button"
                      aria-pressed={i === active}
                      onClick={() => pick(i)}
                      className="toolkit-name cursor-pointer text-left font-display text-xl font-black uppercase tracking-tight outline-none after:absolute after:inset-0 focus-visible:after:outline-3 focus-visible:after:-outline-offset-6 focus-visible:after:outline-current"
                    >
                      {g.group}
                    </button>
                  </h3>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-medium">
                    {g.items.map((s) => (
                      <li key={s} className="flex items-center gap-1.5">
                        <TechIcon name={s} className="shrink-0 text-base" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
