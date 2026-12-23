import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { TbArrowDown, TbArrowUp, TbExternalLink, TbPlayerPauseFilled, TbPlayerPlayFilled } from "react-icons/tb";
import Reveal from "../ui/Reveal";
import Tag from "../ui/Tag";
import WorkVisual from "../ui/WorkVisual";
import { clientWork } from "../../data/portfolio";
import {
  AUTO_MS,
  autoNext,
  IDLE_MS,
  autoPlayRunning,
  clampIndex,
  counterLabel,
  keyToIndex,
  STRIP_HEIGHT,
  stackLayout,
  stackPadding,
} from "../../lib/cardStack";

const SPRING = { type: "spring", stiffness: 380, damping: 34 };

/**
 * Production client sites (the default tab of the Work section), shown as a wallet-style stack:
 * one site is open, the rest peek out above and below it as tilted strips. Click a strip, use the
 * arrow buttons, or press Up/Down/Left/Right/Home/End inside the stack to open another site.
 *
 * The stack auto-plays through the sites in an endless loop. Any action pauses it only while it lasts:
 * picking a site holds that site for IDLE_MS (restarting on every pick), and the pointer or keyboard
 * focus on the stack, scrolling it out of view or hiding the tab pause it until they end. Only the
 * pause button turns it off. It never auto-plays for visitors who prefer reduced motion. The progress bar's CSS animation is the timer:
 * when it ends the next card opens, and pausing the animation pauses the countdown exactly where it is.
 */
export default function ClientWork({ works = clientWork }) {
  const count = works.length;
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const openRef = useRef(null);
  const tabRefs = useRef([]);
  const focusTarget = useRef(null); // "card" | "tab" | null: where focus goes after the stack changes
  const current = clampIndex(active, count);

  const regionRef = useRef(null);
  const inView = useInView(regionRef, { amount: 0.3 });
  const [autoEnabled, setAutoEnabled] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState(false);
  const holdTimer = useRef(null);
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  const [pageVisible, setPageVisible] = useState(() => typeof document === "undefined" || !document.hidden);

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const showAuto = autoEnabled && count > 1 && !reduce;
  const autoRunning = autoPlayRunning({
    enabled: autoEnabled,
    count,
    reducedMotion: reduce,
    held,
    hovered,
    focused,
    inView,
    pageVisible,
  });

  // After a strip click or a key press the strip that had focus is gone, so move focus to the open card
  // (or, when navigating from the tabs, to the newly selected tab).
  useEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = null;
    const el = target === "tab" ? tabRefs.current[current] : openRef.current;
    el?.focus({ preventScroll: true });
  }, [current]);

  if (count === 0) return null;

  const layout = stackLayout(count, current);
  const pad = stackPadding(count, current);
  const transition = reduce ? { duration: 0 } : SPRING;

  const open = (index, moveFocusTo = null) => {
    const next = clampIndex(index, count);
    // The visitor chose a site: hold it for a while, then auto-play carries on.
    setHeld(true);
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHeld(false), IDLE_MS);
    if (next === current) return;
    focusTarget.current = moveFocusTo;
    setActive(next);
  };

  // Only keyboard focus pauses: focus left behind by a mouse click or tap would otherwise stop the loop.
  const onFocus = (e) => setFocused(e.target.matches?.(":focus-visible") ?? false);
  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
  };

  const onKeyDown = (e) => {
    const next = keyToIndex(e.key, current, count);
    if (next === null) return;
    e.preventDefault();
    open(next, e.target.closest?.("[data-stack-tab]") ? "tab" : "card");
  };

  const atStart = current === 0;
  const atEnd = current === count - 1;

  return (
    <Reveal className="pt-4">
      <div
        ref={regionRef}
        role="region"
        aria-roledescription="card stack"
        aria-label="Production sites"
        onKeyDown={onKeyDown}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        {count > 1 && (
          <div role="group" aria-label="Choose a site" className="mb-10 flex flex-wrap gap-3">
            {works.map((w, i) => {
              const selected = i === current;
              return (
                <button
                  key={w.slug}
                  ref={(el) => (tabRefs.current[i] = el)}
                  type="button"
                  data-stack-tab
                  aria-pressed={selected}
                  onClick={() => open(i)}
                  className={`press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink px-4 py-2 font-mono text-xs font-bold uppercase text-ink ${
                    selected ? `${w.accent} shadow-brutal` : "bg-paper-2 shadow-brutal-sm"
                  }`}
                >
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full border-2 border-ink ${w.accent}`} />
                  <span className="opacity-60">{String(i + 1).padStart(2, "0")}</span>
                  {w.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="relative" style={{ paddingTop: pad.top, paddingBottom: pad.bottom }}>
          {layout.map((slot) => {
            const w = works[slot.index];
            const isOpen = slot.side === "active";
            const dark = slot.index % 2 === 0;
            const above = slot.side === "above";

            const position = isOpen
              ? { position: "relative", zIndex: slot.zIndex }
              : {
                  position: "absolute",
                  left: slot.inset,
                  right: slot.inset,
                  height: STRIP_HEIGHT,
                  zIndex: slot.zIndex,
                  ...(above ? { top: slot.top } : { bottom: slot.bottom }),
                };

            return (
              <motion.div
                key={w.slug}
                layout
                transition={transition}
                initial={false}
                animate={{ rotate: isOpen ? 0 : slot.rotate, opacity: slot.hidden ? 0 : 1 }}
                aria-hidden={slot.hidden || undefined}
                data-stack-side={slot.side}
                className={`overflow-hidden border-[2.5px] border-ink ${
                  isOpen
                    ? `shadow-brutal-lg ${dark ? "bg-inverse text-on-inverse" : "bg-yellow text-ink"}`
                    : `shadow-brutal-sm text-ink ${w.accent}`
                } ${slot.hidden ? "pointer-events-none" : ""}`}
                style={{ ...position, borderRadius: 12 }}
              >
                {isOpen ? (
                  <OpenCard work={w} index={slot.index} dark={dark} cardRef={openRef} reduce={reduce} />
                ) : (
                  <button
                    type="button"
                    tabIndex={slot.hidden ? -1 : 0}
                    onClick={() => open(slot.index, "card")}
                    aria-label={`Open ${w.name}`}
                    className={`flex h-full w-full cursor-pointer gap-3 px-4 text-left transition-transform duration-200 sm:px-6 ${
                      above ? "items-start pt-2.5 hover:-translate-y-1" : "items-end pb-2.5 hover:translate-y-1"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate font-display text-lg font-black uppercase leading-tight tracking-tight sm:text-xl">
                      {w.name}
                    </span>
                    <span className="hidden shrink-0 font-mono text-[11px] font-bold uppercase sm:inline">
                      {above ? w.url.replace(/^https?:\/\//, "") : `${w.country} · ${w.year}`}
                    </span>
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>

        {count > 1 && (
          <div className="mt-8 flex items-center justify-between gap-4">
            <StackButton label="Previous site" disabled={atStart} onClick={() => open(current - 1)}>
              <TbArrowUp />
            </StackButton>
            <div className="min-w-0 text-center">
              <p className="font-mono text-sm font-bold text-ink">{counterLabel(current, count)}</p>
              {showAuto ? (
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoEnabled(false)}
                    aria-label="Pause auto-play"
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper-2 text-[10px] text-ink"
                  >
                    <TbPlayerPauseFilled />
                  </button>
                  <span className="relative h-2 w-24 overflow-hidden rounded-full border-2 border-ink bg-paper-2 sm:w-32" aria-hidden="true">
                    <span
                      key={current}
                      data-stack-progress
                      onAnimationEnd={() => setActive((a) => autoNext(a, count))}
                      className="absolute inset-0 origin-left bg-ink"
                      style={{
                        animation: `stack-progress ${AUTO_MS}ms linear forwards`,
                        animationPlayState: autoRunning ? "running" : "paused",
                      }}
                    />
                  </span>
                  <span className="font-mono text-[11px] uppercase text-muted" data-stack-auto-status>
                    {autoRunning ? "Auto" : "Paused"}
                  </span>
                </div>
              ) : (
                <p className="mt-1 flex items-center justify-center gap-2 font-mono text-[11px] uppercase text-muted">
                  Tap a card to open it
                  {count > 1 && !reduce && (
                    <button
                      type="button"
                      onClick={() => setAutoEnabled(true)}
                      aria-label="Resume auto-play"
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper-2 text-[10px] text-ink"
                    >
                      <TbPlayerPlayFilled />
                    </button>
                  )}
                </p>
              )}
            </div>
            <StackButton label="Next site" disabled={atEnd} onClick={() => open(current + 1)}>
              <TbArrowDown />
            </StackButton>
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          {`${works[current].name}, site ${current + 1} of ${count}`}
        </p>
      </div>
    </Reveal>
  );
}

/** The open card: screenshot, details and the live-site link. */
function OpenCard({ work: w, index, dark, cardRef, reduce }) {
  return (
    <motion.article
      ref={cardRef}
      tabIndex={-1}
      aria-labelledby={`work-${w.slug}-title`}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, delay: reduce ? 0 : 0.12 }}
      className="group grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-2"
    >
      <div className={index % 2 ? "lg:order-2" : ""}>
        <WorkVisual work={w} />
      </div>
      <div>
        <p className="flex flex-wrap items-center gap-2">
          <span className={`sticker ${dark ? "bg-blue text-white" : "bg-pink text-ink"}`}>
            ✦ PROJECT {String(index + 1).padStart(2, "0")}
          </span>
          <span className="sticker bg-paper-2">{w.client}</span>
          {w.status && <span className="sticker bg-lime">{w.status}</span>}
        </p>
        <h3
          id={`work-${w.slug}-title`}
          className={`mt-4 font-display text-2xl font-black uppercase tracking-tight [overflow-wrap:anywhere] sm:text-4xl ${
            dark ? "text-on-inverse" : "text-ink"
          }`}
        >
          {w.name}
        </h3>
        <p className={`mt-2 font-mono text-xs uppercase ${dark ? "text-on-inverse/80" : "text-ink"}`}>{w.role}</p>
        <p className={`mt-5 leading-relaxed ${dark ? "text-on-inverse/80" : "text-ink-soft"}`}>{w.summary}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {w.stack.map((s) => (
            <Tag key={s} name={s} />
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-4">
          <a
            href={w.url}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-paper-2 px-5 py-2.5 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
          >
            Visit live site <TbExternalLink />
          </a>
        </div>
      </div>
    </motion.article>
  );
}

/** Round previous/next control. Stays focusable at the ends (aria-disabled) so focus is never dropped. */
function StackButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-paper-2 text-xl text-ink shadow-brutal-sm ${
        disabled ? "cursor-not-allowed opacity-40" : "press"
      }`}
    >
      {children}
    </button>
  );
}
