import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { TbArrowRight, TbBrandGithub, TbBrandLinkedin, TbMenu2, TbX } from "react-icons/tb";
import { navLinks, profile } from "../../data/portfolio";
import { lockScroll, unlockScroll } from "../../lib/smoothScroll";
import useActiveSection from "../../hooks/useActiveSection";
import ThemeToggle from "./ThemeToggle";
import ThemeChoice from "./ThemeChoice";

const ids = navLinks.map((l) => l.id);
const FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint", "bg-violet text-white", "bg-orange"];
const iconBtn =
  "brutal-sm press hidden h-9 w-9 place-items-center rounded-md bg-paper-2 text-lg text-ink";

export default function Navbar() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const active = useActiveSection(ids, isHome);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation and lock body scroll while it's open
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    lockScroll();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      unlockScroll();
    };
  }, [open]);

  const href = (id) => (isHome ? `#${id}` : `/#${id}`);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open
          ? "border-b-[2.5px] border-ink bg-paper/90 backdrop-blur-sm"
          : "border-b-[2.5px] border-transparent"
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-md focus:border-2 focus:border-ink focus:bg-lime focus:px-3 focus:py-2 focus:font-mono focus:font-bold focus:text-ink"
      >
        Skip to content
      </a>
      <nav className="container-x flex h-16 items-center justify-between" aria-label="Primary">
        <Link to="/" className="group sticker press bg-lime font-pixel text-sm" aria-label="Home">
          <span aria-hidden="true">&lt;/&gt;</span>
          <span aria-hidden="true">PRATIK</span>
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {navLinks.map((l) => (
            <li key={l.id}>
              <a
                href={href(l.id)}
                className={`relative rounded-md px-3 py-2 font-mono text-xs font-bold uppercase ${
                  active === l.id ? "text-on-fill" : "text-ink decoration-2 underline-offset-4 hover:underline"
                }`}
              >
                {active === l.id && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-md border-2 border-ink bg-yellow"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <a
            href={profile.socials.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className={`${iconBtn} sm:grid`}
          >
            <TbBrandGithub />
          </a>
          <a
            href={profile.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className={`${iconBtn} sm:grid`}
          >
            <TbBrandLinkedin />
          </a>
          <a
            href={href("contact")}
            className="press hidden items-center gap-2 rounded-lg border-[2.5px] border-ink bg-violet px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-white shadow-brutal sm:inline-flex"
          >
            Hire me <TbArrowRight aria-hidden="true" />
          </a>
          <button
            onClick={() => setOpen((o) => !o)}
            className="brutal-sm press grid h-9 w-9 place-items-center rounded-md bg-paper-2 text-xl text-ink lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <TbX /> : <TbMenu2 />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "100dvh" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="paper-lines overflow-hidden bg-paper lg:hidden"
          >
            <ul className="container-x flex flex-col gap-1 pt-6">
              {navLinks.map((l, i) => (
                <motion.li
                  key={l.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i + 0.1 }}
                >
                  <a
                    href={href(l.id)}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 py-3 font-display text-3xl font-black uppercase tracking-tight text-ink"
                  >
                    <span className={`sticker ${FILLS[i % FILLS.length]}`}>0{i + 1}</span>
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="container-x mt-8 flex gap-3 text-xl">
              <a
                href={profile.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="brutal-sm press grid h-11 w-11 place-items-center rounded-md bg-paper-2 text-ink"
              >
                <TbBrandGithub />
              </a>
              <a
                href={profile.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="brutal-sm press grid h-11 w-11 place-items-center rounded-md bg-paper-2 text-ink"
              >
                <TbBrandLinkedin />
              </a>
            </div>
            <div className="container-x mt-8">
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">Theme</p>
              <ThemeChoice />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
