import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Hero from "../sections/Hero";
import TechMarquee from "../sections/TechMarquee";
import About from "../sections/About";
import IntroVideo from "../sections/IntroVideo";
import Experience from "../sections/Experience";
import Work from "../sections/Work";
import Skills from "../sections/Skills";
import Education from "../sections/Education";
import GitHubActivity from "../sections/GitHubActivity";
import Contact from "../sections/Contact";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { ScrollTrigger } from "../lib/gsap";

export default function Home() {
  useDocumentTitle();
  const { hash } = useLocation();

  // Support deep links like /#contact (incl. arriving from another route)
  useEffect(() => {
    if (!hash) return;
    const id = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    }, 80);
    return () => clearTimeout(id);
  }, [hash]);

  // Recalculate scroll-trigger positions once images/fonts have loaded
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);
    return () => window.removeEventListener("load", refresh);
  }, []);

  return (
    <>
      <Hero />
      <TechMarquee />
      <About />
      <IntroVideo />
      <Experience />
      <Work />
      <Skills />
      <Education />
      <GitHubActivity />
      <Contact />
    </>
  );
}
