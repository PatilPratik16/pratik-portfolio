import { flushSync } from "react-dom";
import { prefersReducedMotion } from "./gsap";
import { BLOT_COVER, getSnapshot, inkBlotSvg, previewTheme, revealRadius, setPreference, svgDataUri } from "./theme";

/**
 * "Ink Spill" theme switch. With the View Transitions API, the new theme is revealed through an organic ink
 * blot that grows from `origin` (the toggle). Without it, colours cross-fade briefly. Reduced motion: instant.
 */

const DURATION = 700;
const EASE = "cubic-bezier(.22,1,.36,1)";
let current = null;
let fadeTimer = null;
let seed = Math.floor(Math.random() * 1e6);

function crossFade(apply) {
  const root = document.documentElement;
  root.classList.add("theme-fading");
  apply();
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => root.classList.remove("theme-fading"), 450);
}

/** Changes the theme preference, animating the change when the resolved theme actually flips. */
export function changeTheme(preference, origin) {
  const apply = () => flushSync(() => setPreference(preference));
  const willFlip = previewTheme(preference) !== getSnapshot().theme;

  // Nothing visible changes, motion is unwanted, the tab is hidden (transitions would stall), or the video
  // theater is open: switch instantly.
  if (
    !willFlip ||
    prefersReducedMotion() ||
    document.visibilityState !== "visible" ||
    document.querySelector('[role="dialog"][aria-modal="true"]')
  ) {
    current?.skipTransition?.();
    apply();
    return;
  }
  if (typeof document.startViewTransition !== "function") {
    crossFade(apply);
    return;
  }

  current?.skipTransition?.();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = origin?.x ?? w - 40;
  const y = origin?.y ?? 32;
  const size = (2 * revealRadius(x, y, w, h)) / BLOT_COVER;
  const mask = svgDataUri(inkBlotSvg(++seed));

  const transition = document.startViewTransition(apply);
  current = transition;
  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          maskImage: [mask, mask],
          maskRepeat: ["no-repeat", "no-repeat"],
          maskSize: ["0px 0px", `${size}px ${size}px`],
          maskPosition: [`${x}px ${y}px`, `${x - size / 2}px ${y - size / 2}px`],
        },
        { duration: DURATION, easing: EASE, pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {
      /* skipped (double click) or aborted: the theme is already applied */
    });
  transition.finished.finally(() => {
    if (current === transition) current = null;
  });
}
