import { TbCertificate, TbSchool } from "react-icons/tb";
import Reveal from "../components/ui/Reveal";
import { certifications, education } from "../data/portfolio";

export default function Education() {
  return (
    <section id="education" className="pb-24 sm:pb-32">
      <div className="container-x grid gap-6 lg:grid-cols-2">
        <Reveal>
          <div className="card h-full bg-mint p-6 sm:p-8">
            <p className="sticker bg-paper-2">
              <TbSchool aria-hidden="true" className="text-sm" /> Education
            </p>
            <h3 className="mt-5 font-display text-2xl font-extrabold uppercase tracking-tight text-ink">{education.degree}</h3>
            <p className="mt-2 text-ink">{education.school}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="sticker bg-paper-2">{education.period}</span>
              <span className="sticker bg-yellow">{education.score}</span>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="card h-full bg-lime p-6 sm:p-8">
            <p className="sticker bg-paper-2">
              <TbCertificate aria-hidden="true" className="text-sm" /> Certifications
            </p>
            <ul className="mt-5 space-y-3">
              {certifications.map((c) => (
                <li
                  key={c.name}
                  className="brutal-sm flex flex-wrap items-center justify-between gap-3 rounded-md bg-paper-2 px-4 py-3"
                >
                  <span className="font-medium text-ink">{c.name}</span>
                  <span className="sticker shrink-0 bg-pink">{c.issuer}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
