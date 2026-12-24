import Lenis from "lenis";
import { gsap, prefersReducedMotion, ScrollTrigger } from "./gsap";

/**
 * Page scrolling with inertia (Lenis). One instance for the whole app, started by hooks/useSmoothScroll.js.
 * Touch and keyboard scrolling stay native. With reduced motion there is no instance: everything here falls
 * back to native, instant jumps.
 */

/** The feel of the page. Lower `lerp` = lazier wheel; `duration` (seconds) = length of a link/button glide. */
const WHEEL = { lerp: 0.09, wheelMultiplier: 1 };
const GLIDE = { duration: 1.2, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2) };

let lenis = null;
let locks = 0;
let releaseHold = null;

// A long message scrolls inside its textarea; a short one lets the page scroll.
const isScrollableTextarea = (node) => node.tagName === "TEXTAREA" && node.scrollHeight > node.clientHeight;

/** Ends a glide where it is, so native scrolling (keys, history, the rail) isn't overwritten by its next frame. */
export function stopGlide() {
  if (lenis?.isScrolling === "smooth") lenis.reset();
}

function create() {
  const instance = new Lenis({ ...WHEEL, smoothWheel: true, syncTouch: false, prevent: isScrollableTextarea });
  const raf = (seconds) => instance.raf(seconds * 1000);
  instance.on("scroll", ScrollTrigger.update);
  // Prioritised: scroll first, so scrubbed animations in the same tick see the new position
  gsap.ticker.add(raf, false, true);
  gsap.ticker.lagSmoothing(0);
  window.addEventListener("keydown", stopGlide, true);
  window.addEventListener("popstate", stopGlide);
  if (locks > 0) instance.stop();
  lenis = instance;

  return () => {
    window.removeEventListener("keydown", stopGlide, true);
    window.removeEventListener("popstate", stopGlide);
    gsap.ticker.remove(raf);
    gsap.ticker.lagSmoothing(500, 33); // GSAP's default
    releaseHold?.();
    instance.destroy();
    lenis = null;
  };
}

/** Starts smooth scrolling and follows the reduced-motion setting while the page is open. Returns a cleanup. */
export function startSmoothScroll() {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  let destroy = null;
  const sync = () => {
    destroy?.();
    destroy = query.matches ? null : create();
  };
  sync();
  query.addEventListener("change", sync);
  return () => {
    query.removeEventListener("change", sync);
    destroy?.();
  };
}

/**
 * Scrolls the page to an element or a y position. Elements land below the navbar: Lenis and scrollIntoView
 * both apply the `scroll-padding-top` set on <html>, so no offset is added here.
 */
export function scrollToTarget(target, { immediate = false, center = false } = {}) {
  if (target == null) return;
  releaseHold?.();
  const isElement = target instanceof Element;

  if (!lenis || prefersReducedMotion()) {
    if (isElement) {
      target.scrollIntoView({ behavior: "instant", block: center ? "center" : "start" });
      holdInPlace(target);
    } else window.scrollTo({ top: target, behavior: "instant" });
    return;
  }

  stopGlide();
  lenis.resize(); // Lenis re-measures the page with a delay; a route or tab may have just changed its height
  if (immediate) lenis.scrollTo(target, { immediate });
  else if (!isElement) lenis.scrollTo(target, GLIDE);
  else glideToElement(target, center);
}

/** Sections that load on the way can move the target, so check on arrival and correct (at most twice). */
function glideToElement(el, center, corrections = 2) {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const offset = center ? (el.getBoundingClientRect().height - (window.innerHeight - padding)) / 2 : 0;
  const onComplete = () => {
    const missedBy = Math.abs(el.getBoundingClientRect().top - padding + offset);
    if (corrections === 0 || missedBy < 2) {
      holdInPlace(el);
      return;
    }
    lenis.resize();
    glideToElement(el, center, corrections - 1);
  };
  lenis.scrollTo(el, { ...GLIDE, offset, onComplete });
}

/**
 * Content above the target can still change height just after arrival (the GitHub section, when its data comes
 * in). Keeps the target where it landed for a moment, until the visitor does anything.
 */
function holdInPlace(el, ms = 4000) {
  const top = el.getBoundingClientRect().top;
  const observer = new ResizeObserver(() => {
    const moved = el.getBoundingClientRect().top - top;
    if (Math.abs(moved) >= 2) window.scrollBy({ top: moved, behavior: "instant" });
  });
  const events = ["wheel", "touchstart", "pointerdown", "keydown", "popstate"];
  const release = () => {
    observer.disconnect();
    clearTimeout(timer);
    events.forEach((type) => window.removeEventListener(type, release, true));
    releaseHold = null;
  };
  const timer = setTimeout(release, ms);
  events.forEach((type) => window.addEventListener(type, release, { capture: true, passive: true }));
  observer.observe(document.body);
  releaseHold = release;
}

/** Pauses page scrolling while an overlay is open. Every lock needs one unlock. */
export function lockScroll() {
  locks += 1;
  lenis?.stop();
}

export function unlockScroll() {
  locks = Math.max(0, locks - 1);
  if (locks === 0) lenis?.start();
}
