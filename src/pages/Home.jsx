import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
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
import { scrollToTarget } from "../lib/smoothScroll";

export default function Home() {
  useDocumentTitle();
  const { hash, key } = useLocation();
  const navigationType = useNavigationType();
  const arrived = useRef(false);

  // The one place that scrolls to a #hash: deep links like /#contact (incl. arriving from another route) and
  // clicks on section links (see useSmoothScroll). `key` changes on every click, so repeating a link works.
  useEffect(() => {
    // Back/forward within the page: the browser restores the scroll position itself
    if (arrived.current && navigationType === "POP") return;
    const id = setTimeout(
      () => {
        arrived.current = true;
        if (hash) scrollToTarget(document.getElementById(hash.slice(1)));
      },
      arrived.current ? 0 : 80
    );
    return () => clearTimeout(id);
  }, [hash, key, navigationType]);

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
