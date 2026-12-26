import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import useTheme from "../../hooks/useTheme";

const SPRING = { type: "spring", stiffness: 300, damping: 20 };
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);
const STARS = [
  { cx: 19.5, cy: 5, r: 1.1, delay: 0.12 },
  { cx: 21, cy: 10.5, r: 0.8, delay: 0.2 },
  { cx: 16, cy: 2.6, r: 0.7, delay: 0.28 },
];

/** Sun ↔ moon: rays retract, a "bite" turns the disc into a crescent, and a few stars pop in. */
function SunMoon({ dark, reduce }) {
  const maskId = `${useId()}-moon`;
  const t = (extra = {}) => (reduce ? { duration: 0 } : { ...SPRING, ...extra });
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] overflow-visible" aria-hidden="true">
      <mask id={maskId}>
        <rect x="-4" y="-4" width="32" height="32" fill="#fff" />
        <motion.circle
          r="6.5"
          fill="#000"
          initial={false}
          animate={dark ? { cx: 16.5, cy: 7.5 } : { cx: 30, cy: -2 }}
          transition={t()}
        />
      </mask>
      <motion.circle
        cx="12"
        cy="12"
        fill="currentColor"
        mask={`url(#${maskId})`}
        initial={false}
        animate={{ r: dark ? 8 : 4.6 }}
        transition={t()}
      />
      <motion.g
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        style={{ originX: "12px", originY: "12px" }}
        initial={false}
        animate={dark ? { rotate: 45, scale: 0, opacity: 0 } : { rotate: 0, scale: 1, opacity: 1 }}
        transition={t()}
      >
        {RAYS.map((deg) => (
          <line key={deg} x1="12" y1="2.2" x2="12" y2="4.4" transform={`rotate(${deg} 12 12)`} />
        ))}
      </motion.g>
      {STARS.map((s) => (
        <motion.circle
          key={s.cx}
          cx={s.cx}
          cy={s.cy}
          r={s.r}
          fill="currentColor"
          style={{ originX: `${s.cx}px`, originY: `${s.cy}px` }}
          initial={false}
          animate={{ scale: dark ? 1 : 0, opacity: dark ? 1 : 0 }}
          transition={t({ delay: dark ? s.delay : 0 })}
        />
      ))}
    </svg>
  );
}

const isTyping = (el) =>
  !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.closest?.("[contenteditable]"));

/**
 * Navbar theme toggle: a neo-brutalist sticker button with a morphing sun/moon.
 * Press D anywhere (outside form fields) to toggle too. `quiet` is the plain version used in the private inbox.
 */
export default function ThemeToggle({ className = "", quiet = false }) {
  const { theme, toggle } = useTheme();
  const reduce = useReducedMotion();
  const buttonRef = useRef(null);
  const [announce, setAnnounce] = useState("");
  const dark = theme === "dark";

  const flip = (source) => {
    toggle(source);
    setAnnounce(dark ? "Light theme on" : "Dark theme on");
  };

  // Keyboard shortcut: D
  const flipRef = useRef(flip);
  useEffect(() => {
    flipRef.current = flip;
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() !== "d" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (isTyping(document.activeElement) || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      flipRef.current(buttonRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <span className={`group relative inline-grid ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={flip}
        aria-pressed={dark}
        aria-label="Dark theme"
        aria-keyshortcuts="D"
        title={quiet ? "Switch theme (D)" : undefined}
        className={
          quiet
            ? "grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-ink/5 hover:text-ink"
            : "brutal-sm press grid h-9 w-9 place-items-center rounded-md bg-paper-2 text-ink"
        }
      >
        {/* wrapper carries the hover tilt so the motion SVG stays transform-free */}
        <span className="grid place-items-center group-hover:animate-wiggle motion-reduce:group-hover:animate-none">
          <SunMoon dark={dark} reduce={reduce} />
        </span>
      </button>
      {!quiet && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1/2 top-full mt-2 hidden whitespace-nowrap rounded-md border-2 border-ink bg-paper-2 px-2 py-0.5 font-hand text-lg leading-tight text-ink opacity-0 shadow-brutal-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 md:block"
          style={{ marginRight: "-1.125rem" }}
        >
          {dark ? "lights on?" : "lights off?"} <span className="font-mono text-[10px] font-bold">[D]</span>
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </span>
  );
}
