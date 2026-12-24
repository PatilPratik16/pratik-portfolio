import { TbArrowUp, TbBrandGithub, TbBrandLinkedin, TbMail } from "react-icons/tb";
import { profile } from "../../data/portfolio";
import { scrollToTarget } from "../../lib/smoothScroll";
import ThemeChoice from "./ThemeChoice";

const iconBtn = "brutal-sm press grid h-10 w-10 place-items-center rounded-md bg-paper-2 text-lg text-ink";

export default function Footer() {
  return (
    <footer className="border-t-[2.5px] border-ink bg-lime py-10">
      <div className="container-x flex flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="flex flex-col items-center gap-4 sm:items-start">
          <p className="text-center font-mono text-xs text-ink sm:text-left">
            © {new Date().getFullYear()} {profile.name}. Designed &amp; built with React, Tailwind, GSAP &amp; Framer Motion.
          </p>
          <ThemeChoice />
        </div>
        <div className="flex items-center gap-3">
          <a href={profile.socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className={iconBtn}>
            <TbBrandGithub />
          </a>
          <a href={profile.socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className={iconBtn}>
            <TbBrandLinkedin />
          </a>
          <a href={`mailto:${profile.email}`} aria-label="Email" className={iconBtn}>
            <TbMail />
          </a>
          <button
            onClick={() => scrollToTarget(0)}
            aria-label="Back to top"
            className="brutal-sm press ml-2 grid h-10 w-10 place-items-center rounded-md bg-yellow text-lg text-ink"
          >
            <TbArrowUp />
          </button>
        </div>
      </div>
    </footer>
  );
}
