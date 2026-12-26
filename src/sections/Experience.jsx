import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { TbPlayerPauseFilled, TbPlayerPlayFilled, TbVolume, TbVolumeOff } from "react-icons/tb";
import { gsap } from "../lib/gsap";
import { autoNext, autoPlayRunning } from "../lib/cardStack";
import { buildRoad, dashPattern, layoutScene, pointAt } from "../lib/roadPath";
import { distanceAhead, lastStopPassed, planWalk, wrapToRoad } from "../lib/walk";
import { createWalkSound, footfalls, rememberSound, soundWanted } from "../lib/walkSound";
import SectionHeading from "../components/ui/SectionHeading";
import Tag from "../components/ui/Tag";
import StopArt from "../components/experience/StopArt";
import Traveller from "../components/experience/Traveller";
import WindingRoad from "../components/experience/WindingRoad";
import { experience } from "../data/portfolio";

const jobs = [...experience].reverse(); // the road runs from the first job to the current one
const newest = jobs.length - 1;

/** Scene sizes in px (see layoutScene). `turn` is the road's corner radius. */
const ROOMY = { height: 335, minColumn: 264, thickness: 50, gap: 50, inset: 52, turn: 84 };
const SNUG = { height: 305, minColumn: 256, thickness: 38, gap: 42, inset: 42, turn: 62 };
const DASHES = { dash: 15, gap: 13 };

const STEP_MS = 4000; // average walk from one job to the next while the map plays; sets the traveller's pace
const EARLY = 24; // px before the start of a stop's text at which a passing traveller opens it
const MARCH = 0.011; // stepping on the spot, in radians of leg swing per ms
const INTRO_SECONDS = 3;
const SWIPE_START = 10; // px of sideways finger travel that counts as swiping the map
const UNLOCK_EVENTS = ["pointerup", "touchend", "click", "keydown"]; // what lets a browser start sound
const PASSIVE_KEYS = ["Tab", "Shift", "Control", "Alt", "Meta"]; // moving through the page isn't using the map

/** The small text buttons above the map. */
const CONTROL =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 font-mono text-[11px] font-bold uppercase text-ink-soft hover:text-ink hover:underline hover:underline-offset-4";

/**
 * Experience as a road map. `active` is the open job: its label, its details and the traveller's destination all
 * follow from it. After the intro the traveller keeps strolling round the road and opens each job on reaching it,
 * until the visitor uses the map; then only the play button starts it again. The traveller never freezes: with
 * nowhere to go it steps on the spot, unless the visitor pressed pause.
 */
export default function Experience() {
  const reduce = useReducedMotion();
  const map = useRef(null); // scrolls sideways when the scene is wider than the page
  const tabs = useRef([]);
  const traveller = useRef(null);
  const walker = useRef({ at: 0, facing: 1 }); // where the traveller is, in px along the road
  const intro = useRef("waiting"); // "waiting" | "playing" | "done"
  const follow = useRef(true); // whether the map scrolls along with the traveller
  const stage = useRef(null); // controls for the road as currently laid out: { walkTo, finishIntro, setGait }
  const bar = useRef(null); // progress towards the next job, in the open stop's label
  const touch = useRef(null);
  const sound = useRef(null);
  const soundButton = useRef(null);

  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(reduce ? newest : 0);
  const activeRef = useRef(active);
  const [ready, setReady] = useState(false); // the intro is over
  const [walking, setWalking] = useState(false);
  const [autoEnabled, setAutoEnabled] = useState(true);
  const [paused, setPaused] = useState(false); // stopped with the pause button, so the traveller rests too
  const [soundOn, setSoundOn] = useState(soundWanted);
  const [audible, setAudible] = useState(false); // false while the browser still blocks sound
  const [focused, setFocused] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const inView = useInView(map, { amount: 0.5 });

  const canAuto = jobs.length > 1 && !reduce;
  const showAuto = canAuto && autoEnabled;
  const autoRunning = autoPlayRunning({
    enabled: autoEnabled,
    count: jobs.length,
    reducedMotion: reduce,
    held: !ready || walking,
    hovered: false, // a resting or passing mouse never pauses this one
    focused,
    inView,
    pageVisible,
  });
  const canMarch = ready && !walking && !reduce && !paused && inView && pageVisible;
  const gait = autoRunning ? "stroll" : canMarch ? "march" : "still";

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(
    () => () => {
      sound.current?.close();
      sound.current = null;
    },
    []
  );

  // Sound is on by default: try at once, and otherwise start on the visitor's first click, tap or key anywhere
  useEffect(() => {
    if (reduce || !soundOn) {
      sound.current?.turnOff();
      return;
    }
    sound.current ??= createWalkSound(setAudible);
    if (audible) return;
    sound.current.turnOn();
    const unlock = (e) => {
      if (!soundButton.current?.contains(e.target)) sound.current?.turnOn(); // the button handles its own click
    };
    UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, true));
    return () => UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
  }, [soundOn, audible, reduce]);

  const toggleSound = () => {
    const next = !(soundOn && audible); // still blocked: the click is asking to hear it
    if (next) sound.current?.turnOn();
    setSoundOn(next);
    rememberSound(next);
  };

  useLayoutEffect(() => {
    const el = map.current;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const view = useMemo(() => {
    if (!width) return null;
    const size = width >= 900 ? ROOMY : SNUG;
    const scene = layoutScene({ ...size, count: jobs.length, width });
    const textWidth = Math.min(scene.column - size.thickness - 28, 320);
    return {
      scene,
      road: buildRoad(scene, size.turn),
      thickness: size.thickness,
      textWidth,
      textLeft: (stop) => stop.x - textWidth / 2,
    };
  }, [width]);

  const show = (i) => {
    activeRef.current = i;
    setActive(i);
  };

  // Sets up the road for the current layout: the one-time intro, the traveller's walks, and the map following them
  useLayoutEffect(() => {
    if (!view?.road) return;
    const el = map.current;
    const { road, scene } = view;
    const all = (selector) => [...el.querySelectorAll(selector)];
    const lines = all(".xp-road");
    const [dashes] = all(".xp-dashes");
    const links = all(".xp-link");
    const stops = all(".xp-stop");
    const legs = [...traveller.current.querySelectorAll("[data-leg]")];
    // Where along the road a passing traveller opens each job: as it comes up to the text, not at its middle
    const opensAt = road.stops.map((stop) => Math.max(0, stop - view.textWidth / 2 - EARLY));
    const maxScroll = Math.max(0, scene.width - el.clientWidth);
    let walk = null;
    let moving = false; // on the way to a chosen stop, or walking in
    let gaitNow = "still";
    let phase = 0; // of the leg swing, in radians
    let leg = 0; // length of the current stretch between two stops, and what is left of it
    let left = 0;
    let x = 0; // the traveller's x in the scene
    let scroll = null; // the map's scroll position while it follows; null when it is at rest

    const drawRoad = (length) => {
      lines.forEach((line) => line.setAttribute("stroke-dasharray", `${length} ${road.total + 1}`));
      dashes.setAttribute("stroke-dasharray", dashPattern(length, road.total, DASHES));
    };

    /** Swings the legs on by `swing` radians, with a sound for each foot that lands: the tune, or just the feet. */
    const swingLegs = (swing, tune = true) => {
      for (let n = footfalls(phase, phase + swing); n > 0; n--) sound.current?.step(tune);
      phase += swing;
    };

    const place = (at, facing) => {
      const point = pointAt(road, at);
      const swing = Math.sin(phase);
      x = point.x;
      walker.current = { at, facing };
      traveller.current.style.transform = `translate3d(${x}px, ${point.y + 8 - Math.abs(swing) * 3}px, 0) scaleX(${facing})`;
      legs.forEach((el, i) =>
        el.setAttribute("transform", `rotate(${(i ? -26 : 26) * swing} ${i ? 5 : -5} -12)`)
      );
    };

    const centred = () => gsap.utils.clamp(0, maxScroll, x - el.clientWidth / 2);
    const trackTraveller = (_time, ms) => {
      const target = centred();
      scroll += (target - scroll) * (1 - Math.exp(-ms / 160));
      const settled = !moving && gaitNow !== "stroll" && Math.abs(target - scroll) < 0.5;
      if (follow.current) el.scrollLeft = settled ? target : scroll;
      if (settled || !follow.current) stopTracking();
    };
    const stopTracking = () => {
      gsap.ticker.remove(trackTraveller);
      scroll = null;
    };
    const startTracking = () => {
      if (!maxScroll || !follow.current || scroll !== null) return;
      scroll = el.scrollLeft;
      gsap.ticker.add(trackTraveller);
    };

    const aimAtNext = () => {
      const next = opensAt[autoNext(activeRef.current, jobs.length)];
      left = distanceAhead(walker.current.at, next, road.total);
      leg = distanceAhead(opensAt[activeRef.current], next, road.total);
    };
    const pace = road.total / (jobs.length * STEP_MS); // px per ms
    const keepMoving = (_time, ms) => {
      const elapsed = Math.min(ms, 100); // don't leap ahead after the tab was asleep
      if (gaitNow === "march") {
        swingLegs(elapsed * MARCH, false);
        place(walker.current.at, walker.current.facing);
        return;
      }
      const distance = pace * elapsed;
      swingLegs(distance / 12);
      left -= distance;
      place(wrapToRoad(walker.current.at + distance, road.total), 1);
      if (left <= 0) {
        show(autoNext(activeRef.current, jobs.length));
        aimAtNext();
      }
      if (bar.current) bar.current.style.transform = `scaleX(${gsap.utils.clamp(0, 1, 1 - left / leg)})`;
    };
    const setGait = (next) => {
      gaitNow = next;
      gsap.ticker.remove(keepMoving);
      if (next === "still") {
        if (moving || intro.current !== "done") return;
        phase = 0;
        place(walker.current.at, walker.current.facing);
        return;
      }
      if (next === "stroll") {
        aimAtNext();
        startTracking();
      }
      gsap.ticker.add(keepMoving);
    };

    const arrive = (i) => {
      moving = false;
      place(road.stops[i], walker.current.facing);
      setWalking(false);
    };
    const jumpTo = (i) => {
      arrive(i);
      if (follow.current) el.scrollLeft = centred();
    };

    const walkTo = (i) => {
      walk?.kill();
      gsap.ticker.remove(keepMoving);
      gaitNow = "still";
      const plan = planWalk({ from: walker.current.at, to: road.stops[i] });
      if (reduce || !plan.seconds) {
        jumpTo(i);
        return;
      }
      const trip = { at: plan.start };
      moving = true;
      setWalking(true);
      startTracking();
      walk = gsap.to(trip, {
        at: plan.end,
        duration: plan.seconds,
        ease: "sine.inOut",
        onUpdate: () => {
          swingLegs(Math.abs(trip.at - walker.current.at) / 12);
          place(trip.at, plan.facing);
        },
        onComplete: () => arrive(i),
      });
    };

    let timeline = null;
    const endIntro = () => {
      intro.current = "done";
      setReady(true);
    };
    /** Completes the road and the stops at once. The traveller stays where it is, ready to walk on. */
    const finishIntro = () => {
      if (intro.current === "done") return;
      timeline?.scrollTrigger?.kill();
      timeline?.progress(1, true).kill();
      moving = false;
      drawRoad(road.total);
      endIntro();
    };
    stage.current = { walkTo, finishIntro, setGait };

    let ctx = null;
    if (intro.current === "waiting" && !reduce) {
      ctx = gsap.context(() => {
        const tip = { length: 0 };
        const end = road.stops[newest];
        drawRoad(0);
        place(0, 1);
        timeline = gsap.timeline({
          scrollTrigger: { trigger: el, start: "top 70%", once: true },
          onStart: () => {
            intro.current = "playing";
            moving = true;
            startTracking();
          },
        });
        const onUpdate = () => {
          drawRoad(tip.length);
          if (intro.current !== "playing") return; // already strolling on while the last of the road is drawn
          const at = Math.min(tip.length, end);
          swingLegs((at - walker.current.at) / 12);
          place(at, 1);
          const passed = lastStopPassed(opensAt, at);
          if (passed > activeRef.current) show(passed);
          if (at === end) {
            moving = false;
            endIntro();
          }
        };
        timeline.to(tip, { length: road.total, duration: INTRO_SECONDS, ease: "none", onUpdate }, 0);
        stops.forEach((stop, i) => {
          const at = (road.stops[i] / road.total) * INTRO_SECONDS - 0.25;
          const y = scene.stops[i].above ? 18 : -18;
          timeline.from(links[i], { opacity: 0, duration: 0.3 }, at);
          timeline.from(stop, { opacity: 0, y, duration: 0.5, ease: "back.out(1.8)" }, at + 0.1);
        });
      }, el);
    } else {
      // Laid out again (or no intro wanted): everything finished, with the traveller at the open job
      if (intro.current !== "done") show(newest);
      drawRoad(road.total);
      jumpTo(activeRef.current);
      endIntro();
    }

    return () => {
      stage.current = null;
      walk?.kill();
      gsap.ticker.remove(keepMoving);
      stopTracking();
      ctx?.revert();
    };
  }, [view, reduce]);

  // Declared after the effect above, so it always steers the stage that effect has just set up
  useLayoutEffect(() => {
    stage.current?.setGait(gait);
  }, [gait, view, reduce]);

  const goTo = (i) => {
    follow.current = true;
    stage.current?.finishIntro();
    show(i);
    stage.current?.walkTo(i);
  };

  /** Ends the auto-play. The traveller goes back to the open job, unless it is still walking in. */
  const stopAuto = () => {
    if (!autoEnabled) return;
    setAutoEnabled(false);
    if (ready) stage.current?.walkTo(activeRef.current);
  };
  const swiped = () => {
    follow.current = false;
    stopAuto();
  };

  const onTabKeyDown = (e) => {
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: newest }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = gsap.utils.clamp(0, newest, next);
    tabs.current[i].focus({ preventScroll: true });
    goTo(i);
  };

  return (
    <section id="experience" className="overflow-x-clip py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          index="02"
          eyebrow="Experience"
          title="Where I've been building."
          description="From React internships to shipping production sites for international clients."
        />

        <div className="relative">
          {!reduce && (
            <div className="absolute -left-2 -top-10 z-10 flex gap-1 sm:left-auto sm:right-0">
              <button
                ref={soundButton}
                type="button"
                aria-label="Walking tune"
                aria-pressed={soundOn && audible}
                onClick={toggleSound}
                className={CONTROL}
              >
                {soundOn && audible ? <TbVolume aria-hidden="true" /> : <TbVolumeOff aria-hidden="true" />}
                {!soundOn ? "Sound off" : audible ? "Sound on" : "Tap for sound"}
              </button>
              {canAuto && (
                <button
                  type="button"
                  aria-label={autoEnabled ? "Pause automatic job changes" : "Play automatic job changes"}
                  onClick={() => {
                    setPaused(autoEnabled);
                    if (autoEnabled) {
                      stopAuto();
                    } else {
                      follow.current = true;
                      setAutoEnabled(true);
                    }
                  }}
                  className={CONTROL}
                >
                  {autoEnabled ? <TbPlayerPauseFilled aria-hidden="true" /> : <TbPlayerPlayFilled aria-hidden="true" />}
                  {autoEnabled ? "Pause" : "Auto-play"}
                </button>
              )}
            </div>
          )}

          <div
            data-xp-auto={!showAuto ? "off" : autoRunning ? "running" : "paused"}
            onClick={stopAuto}
            onKeyDown={(e) => !PASSIVE_KEYS.includes(e.key) && stopAuto()}
            onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
            onBlur={() => setFocused(false)}
          >
            {/* Bleeds into the page's side padding, so on small screens it scrolls from edge to edge */}
            <div
              ref={map}
              data-lenis-prevent-horizontal
              className="relative -mx-5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] sm:-mx-8 [&::-webkit-scrollbar]:hidden"
              onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && swiped()}
              onTouchStart={(e) => {
                touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchMove={(e) => {
                if (!touch.current) return;
                const dx = Math.abs(e.touches[0].clientX - touch.current.x);
                const dy = Math.abs(e.touches[0].clientY - touch.current.y);
                if (Math.max(dx, dy) < SWIPE_START) return;
                touch.current = null; // decided: sideways is a swipe of the map, anything else scrolls the page
                if (dx > dy) swiped();
              }}
            >
              <div
                role="tablist"
                aria-label="Jobs, oldest to newest"
                className="relative"
                style={{ width: view?.scene.width, height: view?.scene.height ?? ROOMY.height }}
                onKeyDown={onTabKeyDown}
                // Keyboard users shouldn't land on a stop that is still invisible
                onFocus={() => intro.current !== "done" && goTo(activeRef.current)}
              >
                {view?.road && <WindingRoad {...view} active={active} />}
                {view?.road && <Traveller ref={traveller} scale={view.thickness > 40 ? 1.1 : 0.85} />}
                {view?.scene.stops.map((stop, i) => {
                  const job = jobs[i];
                  const selected = i === active;
                  return (
                    <button
                      key={job.company + job.period}
                      ref={(node) => {
                        tabs.current[i] = node;
                      }}
                      type="button"
                      role="tab"
                      id={`xp-tab-${i}`}
                      aria-selected={selected}
                      aria-controls={`xp-panel-${i}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => goTo(i)}
                      className="xp-stop group absolute cursor-pointer rounded-md text-left -outline-offset-2"
                      style={{
                        left: view.textLeft(stop),
                        width: view.textWidth,
                        ...(stop.above ? { bottom: view.scene.height - stop.textY + 8 } : { top: stop.textY + 8 }),
                      }}
                    >
                      <span className="flex items-end gap-2">
                        <span
                          className={`font-display text-5xl font-semibold leading-none tracking-tight transition-colors ${
                            selected ? "text-ink" : "text-muted group-hover:text-ink"
                          }`}
                        >
                          {String(i + 1).padStart(2, "0")}.
                        </span>
                        <StopArt
                          name={job.art}
                          className={`h-12 w-auto origin-bottom-left transition duration-300 ${
                            selected ? "scale-110" : "opacity-65 group-hover:-rotate-6 group-hover:opacity-100"
                          }`}
                        />
                      </span>
                      <span className="mt-2 block font-display text-base font-extrabold uppercase leading-tight tracking-tight lg:text-lg">
                        <span className={selected ? "text-gradient" : "px-[0.1em] text-ink-soft group-hover:text-ink"}>
                          {job.role}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-sm font-medium text-ink-soft">{job.company}</span>
                      <span className="mt-0.5 block font-mono text-xs text-muted">{job.period}</span>
                      <span
                        className={`relative mt-1.5 inline-flex h-6 items-center overflow-hidden rounded-md border-2 px-2 font-mono text-[11px] font-bold uppercase text-ink ${
                          selected ? "xp-glow border-ink bg-lime" : "border-dashed border-ink/35 group-hover:border-ink"
                        }`}
                      >
                        {selected ? "Showing details" : "Show details"}
                        {selected && showAuto && ready && (
                          <span
                            aria-hidden="true"
                            ref={bar}
                            data-xp-progress
                            className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-violet"
                            style={{ transform: "scaleX(0)" }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* All panels share one grid cell, so the section keeps the tallest one's height whichever is open */}
            <div className="mt-5 grid">
              {jobs.map((job, i) => (
                <div
                  key={job.company + job.period}
                  role="tabpanel"
                  id={`xp-panel-${i}`}
                  aria-labelledby={`xp-tab-${i}`}
                  className={`grid content-start gap-x-12 gap-y-5 [grid-area:1/1] lg:grid-cols-[1fr_1.6fr] ${
                    i === active ? "opacity-100 transition-opacity duration-300" : "invisible opacity-0 transition-none"
                  }`}
                >
                  <div>
                    <h3 className="font-display text-xl font-extrabold uppercase leading-tight tracking-tight text-ink sm:text-2xl">
                      {job.role} <span className="text-violet">@ {job.company}</span>
                    </h3>
                    <p className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="sticker bg-yellow">{job.period}</span>
                      {job.current && <span className="sticker bg-lime">Now</span>}
                    </p>
                    <p className="mt-3 font-mono text-xs uppercase text-muted">{job.location}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {job.stack.map((s, n) => (
                        <Tag key={s} name={s} index={n} />
                      ))}
                    </div>
                  </div>
                  <ul className="space-y-2.5">
                    {job.points.map((p) => (
                      <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-orange" />
                        <span className="min-w-0 break-words">{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Announces the visitor's own picks only; empty while the map changes by itself */}
          <p className="sr-only" aria-live="polite">
            {showAuto || !jobs.length ? "" : `Showing ${jobs[active].role} at ${jobs[active].company}`}
          </p>
        </div>
      </div>
    </section>
  );
}
