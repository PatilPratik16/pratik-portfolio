import { TbBuilding, TbMapPin, TbSchool, TbWorld } from "react-icons/tb";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import { education, experience, profile } from "../data/portfolio";

const current = experience.find((e) => e.current);

const facts = [
  { icon: TbBuilding, label: "Currently", value: current ? `${current.role} @ ${current.company}` : "—" },
  { icon: TbWorld, label: "Clients in", value: "USA · Norway" },
  { icon: TbMapPin, label: "Based in", value: profile.location },
  { icon: TbSchool, label: "Education", value: `B.E. Computer Science · ${education.score}` },
];

const NOTE_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint"];
const NOTE_TILTS = ["rotate-1", "-rotate-1", "-rotate-1", "rotate-1"];

/** Splits the first paragraph so its opening words can be set as a handwritten lead-in. */
function leadIn(text, words = 5) {
  const parts = text.split(" ");
  return [parts.slice(0, words).join(" "), parts.slice(words).join(" ")];
}

export default function About() {
  return (
    <section id="about" className="paper-lines border-y-[2.5px] border-ink bg-paper-2 py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading index="01" eyebrow="About me" title="Design-minded engineer who ships." />
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5 font-sans text-lg leading-relaxed text-ink-soft">
            {profile.summary.map((p, i) => {
              if (i !== 0) {
                return (
                  <Reveal key={i} delay={i * 0.08}>
                    <p>{p}</p>
                  </Reveal>
                );
              }
              const [lead, rest] = leadIn(p);
              return (
                <Reveal key={i} delay={i * 0.08}>
                  <p>
                    <span className="font-hand text-2xl font-bold text-ink">{lead}</span> {rest}
                  </p>
                </Reveal>
              );
            })}
          </div>
          <Reveal delay={0.15}>
            <ul className="grid grid-cols-1 gap-6 pt-3 sm:grid-cols-2">
              {facts.map(({ icon: Icon, label, value }, i) => (
                <li key={label}>
                  <div className={`${NOTE_TILTS[i]} h-full`}>
                    <div className={`brutal-sm relative h-full rounded-md p-4 pt-5 ${NOTE_FILLS[i % NOTE_FILLS.length]}`}>
                      <span aria-hidden="true" className="tape pointer-events-none -top-3 left-1/2 -ml-[42px] -rotate-3" />
                      <span className="inline-grid rounded-md border-2 border-ink bg-paper-2 p-2 text-ink">
                        <Icon />
                      </span>
                      <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">{label}</p>
                      <p className="mt-1 text-sm font-medium text-ink">{value}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
