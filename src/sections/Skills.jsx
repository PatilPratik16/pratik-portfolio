import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import TechIcon from "../components/ui/TechIcon";
import { skills } from "../data/portfolio";

const FILLS = ["bg-lime", "bg-pink", "bg-violet text-white", "bg-yellow", "bg-mint", "bg-orange"];

export default function Skills() {
  return (
    <section id="skills" className="py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="04"
          eyebrow="Skills & tools"
          title="My toolkit."
          description="What I use day to day, from component systems and motion to CMS modelling and the AI tools that speed it all up."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((g, i) => (
            <Reveal key={g.group} delay={(i % 3) * 0.08}>
              <div className={`card press h-full p-6 ${FILLS[i % FILLS.length]}`}>
                <h3 className="sticker bg-paper-2">{g.group}</h3>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {g.items.map((s) => (
                    <li
                      key={s}
                      className="flex items-center gap-2 rounded-md border-2 border-ink bg-paper-2 px-3 py-2 text-sm font-medium text-ink"
                    >
                      <TechIcon name={s} className="text-base text-ink" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
