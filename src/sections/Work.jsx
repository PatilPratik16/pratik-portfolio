import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TbBriefcase, TbFlask } from "react-icons/tb";
import SectionHeading from "../components/ui/SectionHeading";
import ClientWork from "../components/work/ClientWork";
import PersonalProjects from "../components/work/PersonalProjects";
import { clientWork, projects } from "../data/portfolio";

const TABS = [
  {
    id: "production",
    label: "Production sites",
    note: "Client work at Ciphernutz",
    count: clientWork.length,
    Icon: TbBriefcase,
    Panel: ClientWork,
  },
  {
    id: "personal",
    label: "Personal projects",
    note: "Learning builds & experiments",
    count: projects.length,
    Icon: TbFlask,
    Panel: PersonalProjects,
  },
];

/** Old #projects links (nav, /project redirect) open the personal tab. */
const tabFromHash = (hash) => (hash === "#projects" ? "personal" : "production");

export default function Work() {
  const { hash } = useLocation();
  const [tab, setTab] = useState(() => tabFromHash(hash));
  const tabRefs = useRef([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (hash === "#projects" || hash === "#work") setTab(tabFromHash(hash));
  }, [hash]);

  const onKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next =
      e.key === "ArrowRight" ? (i + 1) % TABS.length
      : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length
      : e.key === "Home" ? 0
      : e.key === "End" ? TABS.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const { Panel } = TABS.find((t) => t.id === tab);

  return (
    <section id="work" className="py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="03"
          eyebrow="Work"
          title="Built for clients. Built to learn."
          description="Production sites I shipped at Ciphernutz, for clients in the USA and Norway and for the Ciphernutz website itself, plus the personal projects where I learned the craft."
        />

        <div
          id="projects"
          role="tablist"
          aria-label="Work type"
          onKeyDown={onKeyDown}
          className="mb-12 grid gap-3 sm:inline-grid sm:grid-cols-2 sm:gap-4"
        >
          {TABS.map((t, i) => {
            const selected = tab === t.id;
            return (
              <button
                key={t.id}
                ref={(el) => (tabRefs.current[i] = el)}
                type="button"
                role="tab"
                id={`work-tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`work-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(t.id)}
                className={`brutal-sm press relative isolate flex items-center gap-3 rounded-lg px-4 py-3 text-left ${
                  selected ? "text-on-fill" : "bg-paper-2 text-ink"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="work-tab"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-[6px] bg-lime"
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-md border-2 border-ink text-xl text-ink ${
                    selected ? "bg-white" : "bg-yellow"
                  }`}
                >
                  <t.Icon />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-black uppercase leading-tight tracking-tight sm:text-lg">
                    {t.label}
                    <span className="ml-2 font-mono text-xs font-bold">{t.count}</span>
                  </span>
                  <span className={`block font-mono text-[11px] uppercase ${selected ? "text-on-fill/75" : "text-ink-soft"}`}>
                    {t.note}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            id={`work-panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`work-tab-${tab}`}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Panel />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
