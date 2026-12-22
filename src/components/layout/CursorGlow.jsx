import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";

/**
 * Soft spotlight + ring that trails the pointer and grows over links/buttons.
 * Only on fine pointers (desktop) and when motion is allowed. Native cursor stays visible.
 */
export default function CursorGlow() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 300, damping: 30, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 300, damping: 30, mass: 0.5 });

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine || reduce) return;
    setEnabled(true);
    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setHovering(!!e.target.closest?.("a, button, [role='button'], input, textarea"));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, x, y]);

  if (!enabled) return null;

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 -z-[5] h-[480px] w-[480px] rounded-full dark:h-[560px] dark:w-[560px]"
        style={{
          x: sx,
          y: sy,
          translateX: "-50%",
          translateY: "-50%",
          background: "radial-gradient(circle, var(--glow-color, rgba(108,76,255,0.06)), transparent 60%)",
        }}
      />
      <motion.div
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[80] rounded-full border-2 border-ink transition-colors ${
          hovering ? "bg-lime/60" : "bg-transparent"
        }`}
        style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
        animate={{ width: hovering ? 44 : 22, height: hovering ? 44 : 22, opacity: hovering ? 1 : 0.6 }}
        transition={{ type: "spring", stiffness: 400, damping: 28 }}
      />
    </>
  );
}
