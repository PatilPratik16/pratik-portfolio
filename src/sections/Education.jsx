import { TbSchool } from "react-icons/tb";
import Reveal from "../components/ui/Reveal";
import { education } from "../data/portfolio";

export default function Education() {
  return (
    <section id="education" className="pb-24 sm:pb-32">
      <div className="container-x">
        <Reveal>
          <div className="card flex flex-col gap-6 bg-mint p-6 sm:p-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="sticker bg-paper-2">
                <TbSchool aria-hidden="true" className="text-sm" /> Education
              </p>
              <h3 className="mt-5 font-display text-2xl font-extrabold uppercase tracking-tight text-ink">{education.degree}</h3>
              <p className="mt-2 text-ink">{education.school}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <span className="sticker bg-paper-2">{education.period}</span>
              <span className="sticker bg-yellow">{education.score}</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
