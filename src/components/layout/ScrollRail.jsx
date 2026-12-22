import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { navLinks } from "../../data/portfolio";

const MIN_THUMB = 44;
const IDLE_MS = 1100;

const docMetrics = () => {
  const el = document.documentElement;
  return { docH: el.scrollHeight, vh: window.innerHeight, y: window.scrollY };
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Custom vertical scrollbar for the page (the native one is hidden in index.css).
 * Purely a pointer affordance: wheel, keyboard and touch scrolling stay native, so the rail is aria-hidden.
 * Position updates write styles straight to the DOM (no re-render per scroll frame).
 */
export default function ScrollRail() {
  const { pathname } = useLocation();
  const track = useRef(null);
  const thumb = useRef(null);
  const badge = useRef(null);
  const geo = useRef({ trackH: 0, thumbH: MIN_THUMB, max: 0 });
  const drag = useRef(null);
  const idle = useRef(0);
  const [scrollable, setScrollable] = useState(false);
  const [active, setActive] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [ticks, setTicks] = useState([]);

  const paint = useCallback(() => {
    const t = track.current;
    if (!t || !thumb.current) return;
    const { docH, vh, y } = docMetrics();
    const trackH = t.clientHeight;
    const max = Math.max(1, docH - vh);
    const thumbH = Math.min(trackH, Math.max(MIN_THUMB, (trackH * vh) / docH));
    const p = Math.min(1, Math.max(0, y / max));
    geo.current = { trackH, thumbH, max };
    thumb.current.style.height = `${thumbH}px`;
    thumb.current.style.transform = `translate3d(0, ${p * (trackH - thumbH)}px, 0)`;
    if (badge.current) badge.current.textContent = `${Math.round(p * 100)}%`;
  }, []);

  const measure = useCallback(() => {
    const { docH, vh } = docMetrics();
    setScrollable(docH > vh + 4);
    const t = track.current;
    if (t) {
      const trackH = t.clientHeight;
      const max = Math.max(1, docH - vh);
      setTicks(
        pathname === "/"
          ? navLinks
              .map(({ id, label }) => {
                const el = document.getElementById(id);
                if (!el) return null;
                const top = el.getBoundingClientRect().top + window.scrollY;
                return { id, label, at: Math.min(1, Math.max(0, top / max)) * trackH };
              })
              .filter(Boolean)
          : []
      );
    }
    paint();
  }, [pathname, paint]);

  const wake = useCallback(() => {
    setActive(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setActive(false), IDLE_MS);
  }, []);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
      wake();
    };
    const ro = new ResizeObserver(() => requestAnimationFrame(measure));
    ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle.current);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [measure, paint, wake]);

  const scrollToY = (top, smooth) =>
    window.scrollTo({ top, behavior: smooth && !reducedMotion() ? "smooth" : "instant" });

  const onThumbDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startScroll: window.scrollY };
    setDragging(true);
  };

  const onThumbMove = (e) => {
    if (!drag.current) return;
    const { trackH, thumbH, max } = geo.current;
    const room = Math.max(1, trackH - thumbH);
    scrollToY(drag.current.startScroll + ((e.clientY - drag.current.startY) / room) * max, false);
  };

  const onThumbUp = () => {
    drag.current = null;
    setDragging(false);
    wake();
  };

  // Click on the bare track: centre the thumb on the click point
  const onTrackDown = (e) => {
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    const { trackH, thumbH, max } = geo.current;
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top - thumbH / 2;
    scrollToY((Math.min(Math.max(0, y), trackH - thumbH) / Math.max(1, trackH - thumbH)) * max, true);
  };

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" });
  };

  const awake = active || dragging;

  return (
    <div
      aria-hidden="true"
      data-awake={awake || undefined}
      className={`scroll-rail group/rail fixed bottom-4 right-1 top-20 z-[55] w-4 transition-opacity duration-300 sm:right-1.5 ${
        scrollable ? "" : "pointer-events-none opacity-0"
      }`}
    >
      {/* track */}
      <div
        ref={track}
        onPointerDown={onTrackDown}
        className="absolute inset-y-0 left-1/2 w-4 -ml-2 cursor-pointer"
      >
        <span className="scroll-rail-line pointer-events-none absolute inset-y-0 left-1/2 -ml-px w-0.5" />

        {ticks.map((t) => (
          <span
            key={t.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              jumpTo(t.id);
            }}
            style={{ top: t.at }}
            className="group/tick absolute left-1/2 -ml-[5px] -mt-[1.5px] h-[3px] w-[10px] cursor-pointer rounded-full bg-ink/40 hover:bg-ink"
          >
            <span className="pointer-events-none absolute right-5 top-1/2 -mt-3 whitespace-nowrap rounded-md border-2 border-ink bg-yellow px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink opacity-0 shadow-brutal-sm transition-opacity duration-150 group-hover/tick:opacity-100">
              {t.label}
            </span>
          </span>
        ))}

        {/* thumb */}
        <div
          ref={thumb}
          onPointerDown={onThumbDown}
          onPointerMove={onThumbMove}
          onPointerUp={onThumbUp}
          onPointerCancel={onThumbUp}
          className={`scroll-rail-thumb absolute left-0 top-0 w-full touch-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
        >
          <span className="scroll-rail-pill absolute inset-y-0 left-1/2 rounded-full border-2 border-ink bg-lime" />
          <span
            ref={badge}
            className="scroll-rail-badge pointer-events-none absolute right-6 top-1/2 -mt-3 rounded-md border-2 border-ink bg-lime px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink shadow-brutal-sm"
          />
        </div>
      </div>
    </div>
  );
}
