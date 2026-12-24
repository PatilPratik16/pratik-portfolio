import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { startSmoothScroll } from "../lib/smoothScroll";

/** Moves the Tab starting point to `el` without leaving it focused, as native #hash navigation does. */
function moveTabStart(el) {
  const hadTabIndex = el.hasAttribute("tabindex");
  if (!hadTabIndex) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  el.blur();
  if (!hadTabIndex) el.removeAttribute("tabindex");
}

/**
 * Runs smooth scrolling for the app, and sends plain clicks on same-page #hash links through the router, so
 * Home's hash effect is the only thing that scrolls to a section. The skip link (#main) stays native.
 */
export default function useSmoothScroll() {
  const navigate = useNavigate();

  useEffect(startSmoothScroll, []);

  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.("a[href]");
      if (!link || link.target || !link.hash || link.hash === "#main") return;
      const { origin, pathname, search, hash } = window.location;
      if (link.origin !== origin || link.pathname !== pathname) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      moveTabStart(target);
      // Like the browser: clicking the current hash again adds no history entry
      navigate({ pathname, search, hash: link.hash }, { replace: link.hash === hash });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate]);
}
