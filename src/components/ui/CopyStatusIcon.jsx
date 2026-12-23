import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TbCheck, TbCopy } from "react-icons/tb";

/**
 * Copy icon that pops into a green tick while `copied` is true. Decorative: the toast and the button's
 * label announce the copy. Both icons share one grid cell and cross-fade, so the tick shows immediately
 * (no waiting for the copy icon's exit); opacity uses a short fade, only scale/rotate use the spring.
 */
const POP = {
  scale: { type: "spring", stiffness: 520, damping: 24 },
  rotate: { type: "spring", stiffness: 520, damping: 24 },
  opacity: { duration: 0.15 },
};

export default function CopyStatusIcon({ copied, className = "" }) {
  const reduce = useReducedMotion();
  const anim = reduce
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } } }
    : {
        initial: { scale: 0.4, opacity: 0, rotate: -25 },
        animate: { scale: 1, opacity: 1, rotate: 0, transition: POP },
        exit: { scale: 0.6, opacity: 0, transition: { duration: 0.12 } },
      };
  return (
    <span aria-hidden="true" className={`inline-grid h-5 w-5 shrink-0 place-items-center ${className}`}>
      <AnimatePresence initial={false}>
        {copied ? (
          <motion.span
            key="check"
            {...anim}
            data-copied
            className="grid h-5 w-5 place-items-center rounded-full bg-success text-[13px] text-white [grid-area:1/1]"
          >
            <TbCheck strokeWidth={3} />
          </motion.span>
        ) : (
          <motion.span key="copy" {...anim} className="grid h-5 w-5 place-items-center [grid-area:1/1]">
            <TbCopy />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
