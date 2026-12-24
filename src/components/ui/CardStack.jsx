import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { TbArrowDown, TbArrowUp, TbPlayerPauseFilled, TbPlayerPlayFilled } from "react-icons/tb";
import Reveal from "./Reveal";
import {
  AUTO_MS,
  autoNext,
  autoPlayRunning,
  centredScrollLeft,
  clampIndex,
  counterLabel,
  IDLE_MS,
  keyToIndex,
  STRIP_HEIGHT,
  stackLayout,
  stackPadding,
  swipeToIndex,
} from "../../lib/cardStack";

const SPRING = { type: "spring", stiffness: 380, damping: 34 };

/**
 * Wallet-style card stack (used by both tabs of the Work section): one item is open, the rest peek out
 * above and below it as tilted strips. Pick an item with the tabs on top, by clicking a strip, with the
 * up/down buttons, with Up/Down/Left/Right/Home/End inside the stack, or by swiping left/right on touch.
 *
 * It auto-plays through the items in an endless loop. Any action pauses it only while it lasts: picking
 * an item holds it for IDLE_MS (restarting on every pick), and the pointer or keyboard focus on the
 * stack, scrolling it out of view or hiding the tab pause it until they end. Only the pause button turns
 * it off. It never auto-plays for visitors who prefer reduced motion. The progress bar's CSS animation
 * is the timer: when it ends the next card opens, and pausing the animation pauses the countdown exactly.
 *
 * Props
 *  items        the things to show
 *  getKey       item → unique, stable string (also used in element ids)
 *  getName      item → display name (tabs, strips, announcements)
 *  getAccent    item → background utility for its tab dot and strip, e.g. "bg-lime"
 *  getStripMeta (item, "above" | "below") → short text on the right of a strip (hidden on phones)
 *  renderOpen   ({ item, index, dark, titleId }) → contents of the open card; put titleId on its heading
 *  label        accessible name of the stack, e.g. "Production sites"
 *  noun         what one item is called, e.g. "site" → "Previous site", "site 2 of 3"
 */
export default function CardStack({ items, getKey, getName, getAccent, getStripMeta, renderOpen, label, noun }) {
  const count = items.length;
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const openRef = useRef(null);
  const tabRefs = useRef([]);
  const tabRowRef = useRef(null);
  const swipeStart = useRef(null);
  const suppressClick = useRef(false);
  const focusTarget = useRef(null); // "card" | "tab" | null: where focus goes after the stack changes
  const current = clampIndex(active, count);

  const regionRef = useRef(null);
  const inView = useInView(regionRef, { amount: 0.3 });
  const [autoEnabled, setAutoEnabled] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState(false);
  const holdTimer = useRef(null);
  const [pageVisible, setPageVisible] = useState(() => typeof document === "undefined" || !document.hidden);

  useEffect(() => () => clearTimeout(holdTimer.current), []);

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // After a strip click or a key press the strip that had focus is gone, so move focus to the open card
  // (or, when navigating from the tabs, to the newly selected tab).
  useEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = null;
    const el = target === "tab" ? tabRefs.current[current] : openRef.current;
    el?.focus({ preventScroll: true });
  }, [current]);

  // Keep the selected tab visible in the (phone-width) scrolling tab row, also during auto-play.
  // Only the row scrolls sideways; the page never moves.
  useEffect(() => {
    const row = tabRowRef.current;
    const tab = tabRefs.current[current];
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    const left = centredScrollLeft({
      tabLeft: tab.offsetLeft - row.offsetLeft,
      tabWidth: tab.offsetWidth,
      rowWidth: row.clientWidth,
      scrollWidth: row.scrollWidth,
    });
    row.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [current, reduce]);

  if (count === 0) return null;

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

  const layout = stackLayout(count, current);
  const pad = stackPadding(count, current);
  const transition = reduce ? { duration: 0 } : SPRING;

  // `target` is an index, or a function from the latest index to the next one. Moves are always computed
  // from React's latest state, so clicks/keys/swipes arriving faster than re-renders never use a stale index.
  const open = (target, moveFocusTo = null) => {
    // The visitor chose an item: hold it for a while, then auto-play carries on.
    setHeld(true);
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHeld(false), IDLE_MS);
    focusTarget.current = moveFocusTo;
    setActive((a) => {
      const from = clampIndex(a, count);
      const next = typeof target === "function" ? target(from) : target;
      return clampIndex(next ?? from, count);
    });
  };
  const step = (delta) => open((a) => a + delta);

  // Only keyboard focus pauses: focus left behind by a mouse click or tap would otherwise stop the loop.
  const onFocus = (e) => setFocused(e.target.matches?.(":focus-visible") ?? false);
  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
  };

  // Touch swipe: left = next, right = previous. touch-action: pan-y leaves vertical scrolling to the page.
  const onPointerDown = (e) => {
    swipeStart.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (swipeToIndex(dx, dy, current, count) === null) return;
    // The swipe may end on a strip: don't also "click" it. The flag is cleared right after the click
    // that would follow, so a swipe that produces no click can never swallow a later real click.
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    open((a) => swipeToIndex(dx, dy, a, count));
  };
  const onClickCapture = (e) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const onKeyDown = (e) => {
    if (keyToIndex(e.key, current, count) === null) return;
    e.preventDefault();
    open((a) => keyToIndex(e.key, a, count), e.target.closest?.("[data-stack-tab]") ? "tab" : "card");
  };

  return (
    <Reveal className="pt-4">
      <div
        ref={regionRef}
        role="region"
        aria-roledescription="card stack"
        aria-label={label}
        onKeyDown={onKeyDown}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        {count > 1 && (
          <div
            ref={tabRowRef}
            data-lenis-prevent-horizontal
            role="group"
            aria-label={`Choose a ${noun}`}
            className="-mx-1 mb-8 flex gap-3 overflow-x-auto px-1 pb-3 pt-1 [scrollbar-width:thin] sm:mb-10 sm:flex-wrap sm:overflow-visible"
          >
            {items.map((item, i) => {
              const selected = i === current;
              const accent = getAccent(item, i);
              return (
                <button
                  key={getKey(item)}
                  ref={(el) => (tabRefs.current[i] = el)}
                  type="button"
                  data-stack-tab
                  aria-pressed={selected}
                  onClick={() => open(i)}
                  className={`press inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border-[2.5px] border-ink px-4 py-2 font-mono text-xs font-bold uppercase text-ink ${
                    selected ? `${accent} shadow-brutal` : "bg-paper-2 shadow-brutal-sm"
                  }`}
                >
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full border-2 border-ink ${accent}`} />
                  <span className="opacity-60">{String(i + 1).padStart(2, "0")}</span>
                  {getName(item)}
                </button>
              );
            })}
          </div>
        )}

        <div
          // isolate: the cards' z-indexes (up to 100) only order them among themselves and can never
          // lift them over page chrome such as the fixed navbar (z-50).
          className="relative isolate"
          style={{ paddingTop: pad.top, paddingBottom: pad.bottom, touchAction: "pan-y" }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipeStart.current = null)}
          onClickCapture={onClickCapture}
        >
          {layout.map((slot) => {
            const item = items[slot.index];
            const key = getKey(item);
            const name = getName(item);
            const isOpen = slot.side === "active";
            const dark = slot.index % 2 === 0;
            const above = slot.side === "above";
            const meta = isOpen ? null : getStripMeta?.(item, slot.side);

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
                key={key}
                layout
                transition={transition}
                initial={false}
                animate={{ rotate: isOpen ? 0 : slot.rotate, opacity: slot.hidden ? 0 : 1 }}
                aria-hidden={slot.hidden || undefined}
                data-stack-side={slot.side}
                className={`overflow-hidden border-[2.5px] border-ink ${
                  isOpen
                    ? `shadow-brutal-lg ${dark ? "bg-inverse text-on-inverse" : "bg-yellow text-ink"}`
                    : `shadow-brutal-sm text-ink ${getAccent(item, slot.index)}`
                } ${slot.hidden ? "pointer-events-none" : ""}`}
                style={{ ...position, borderRadius: 12 }}
              >
                {isOpen ? (
                  <motion.article
                    ref={openRef}
                    tabIndex={-1}
                    aria-labelledby={`stack-${key}-title`}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25, delay: reduce ? 0 : 0.12 }}
                    className="group grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-2"
                  >
                    {renderOpen({ item, index: slot.index, dark, titleId: `stack-${key}-title` })}
                  </motion.article>
                ) : (
                  <button
                    type="button"
                    tabIndex={slot.hidden ? -1 : 0}
                    onClick={() => open(slot.index, "card")}
                    aria-label={`Open ${name}`}
                    className={`flex h-full w-full cursor-pointer gap-3 px-4 text-left transition-transform duration-200 sm:px-6 ${
                      above ? "items-start pt-2.5 hover:-translate-y-1" : "items-end pb-2.5 hover:translate-y-1"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate font-display text-lg font-black uppercase leading-tight tracking-tight sm:text-xl">
                      {name}
                    </span>
                    {meta && (
                      <span className="hidden max-w-[45%] shrink-0 truncate font-mono text-[11px] font-bold uppercase sm:inline">
                        {meta}
                      </span>
                    )}
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>

        {count > 1 && (
          <div className="mt-8 flex items-center justify-between gap-4">
            <StackButton label={`Previous ${noun}`} disabled={current === 0} onClick={() => step(-1)}>
              <TbArrowUp />
            </StackButton>
            <div className="min-w-0 text-center">
              <p className="font-mono text-sm font-bold text-ink">{counterLabel(current, count)}</p>
              {showAuto ? (
                <div className="mt-2 flex items-center justify-center gap-2">
                  <RoundToggle label="Pause auto-play" onClick={() => setAutoEnabled(false)}>
                    <TbPlayerPauseFilled />
                  </RoundToggle>
                  <span
                    className="relative h-2 w-24 overflow-hidden rounded-full border-2 border-ink bg-paper-2 sm:w-32"
                    aria-hidden="true"
                  >
                    <span
                      key={current}
                      data-stack-progress
                      onAnimationEnd={() => {
                        focusTarget.current = null; // an auto step never moves focus
                        setActive((a) => autoNext(a, count));
                      }}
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
                  {!reduce && (
                    <RoundToggle label="Resume auto-play" onClick={() => setAutoEnabled(true)}>
                      <TbPlayerPlayFilled />
                    </RoundToggle>
                  )}
                </p>
              )}
            </div>
            <StackButton label={`Next ${noun}`} disabled={current === count - 1} onClick={() => step(1)}>
              <TbArrowDown />
            </StackButton>
          </div>
        )}

        {/* Quiet while auto-playing (no announcement every few seconds); announces the visitor's own picks. */}
        <p className="sr-only" aria-live={autoRunning ? "off" : "polite"} data-stack-live>
          {`${getName(items[current])}, ${noun} ${current + 1} of ${count}`}
        </p>
      </div>
    </Reveal>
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

/** Small pause/play button next to the progress bar. */
function RoundToggle({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper-2 text-[10px] text-ink"
    >
      {children}
    </button>
  );
}
