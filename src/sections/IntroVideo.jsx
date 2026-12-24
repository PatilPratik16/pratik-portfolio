import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import { TbBadgeCc, TbClockHour4, TbMovie } from "react-icons/tb";
import { gsap, prefersReducedMotion, ScrollTrigger } from "../lib/gsap";
import {
  fallbackPosterUrl,
  normalizeChapters,
  parseVideoUrl,
  posterUrl,
  preconnectOrigins,
  readDeepLink,
  withVideoParams,
} from "../lib/video";
import { lockScroll, scrollToTarget, unlockScroll } from "../lib/smoothScroll";
import { introVideo } from "../data/portfolio";
import PosterCard from "../components/video/PosterCard";
import ChapterList from "../components/video/ChapterList";
import VideoTheater from "../components/video/VideoTheater";
import "../components/video/video.css";

const parsed = parseVideoUrl(introVideo.url);
const READY = parsed.provider !== null;
/*
 * Poster candidates, best first: your own thumbnail (`introVideo.poster`), then YouTube's HD thumbnail, then its
 * always-available 480×360 one. If one fails to load, the next is tried; if all fail, a violet placeholder shows.
 */
const POSTERS = READY
  ? [...new Set([posterUrl(parsed, introVideo.poster), posterUrl(parsed), fallbackPosterUrl(parsed)].filter(Boolean))]
  : [];
const CHAPTERS = READY ? normalizeChapters(introVideo.chapters) : [];
const HAS_CAPTIONS = parsed.provider === "file" && !!introVideo.captions;

let preconnected = false;
/** Warm up the player's origins on hover/focus so the click feels instant. Opens sockets only: no requests, no cookies. */
function preconnect() {
  if (preconnected || !READY) return;
  preconnected = true;
  for (const href of preconnectOrigins(parsed)) {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    document.head.appendChild(link);
  }
}

const replaceUrl = (opts) =>
  window.history.replaceState(window.history.state, "", withVideoParams(window.location.href, opts));

/** Intro documentary: an unnumbered, dark "feature presentation" band between About and Experience. */
export default function IntroVideo() {
  // Render only when there is a playable video: an empty or unrecognised `url` hides the section entirely.
  if (!introVideo.enabled || !READY) return null;
  return <IntroVideoBand />;
}

function IntroVideoBand() {
  const root = useRef(null);
  const triggerRef = useRef(null);
  const reduce = useReducedMotion();
  const [deepLink] = useState(() => readDeepLink(window.location.search));
  const [highlight, setHighlight] = useState(READY && deepLink.video);
  const [posterIndex, setPosterIndex] = useState(0);
  const poster = POSTERS[posterIndex] ?? null;
  const [open, setOpen] = useState(null); // { start } while the theater is open
  const [closing, setClosing] = useState(false);
  const isOpen = open !== null;

  const words = introVideo.title.trim().split(/\s+/);

  // Scroll-in: curtain reveal, letterbox bars, sticker drop, title rise. None at all for reduced motion.
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const scrollTrigger = { trigger: root.current, start: "top 75%", once: true };
      // Reduced motion: no scroll animation at all, content is simply there (same as the other sections).
      if (prefersReducedMotion()) return;
      const tl = gsap.timeline({ scrollTrigger });
      tl
        .from(".iv-sticker", { y: -70, rotation: -16, opacity: 0, duration: 0.75, ease: "back.out(2.4)" })
        .from(".iv-word", { yPercent: 110, opacity: 0, duration: 0.7, stagger: 0.07, ease: "power3.out" }, "-=0.45")
        .from(".iv-fade", { y: 14, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power2.out" }, "-=0.45")
        .fromTo(
          ".iv-card",
          { clipPath: "inset(50% 0% 50% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power4.out", clearProps: "clipPath" },
          "-=0.5"
        )
        .from(".iv-bar-top", { yPercent: -100, duration: 0.6, ease: "power3.out" }, "-=0.5")
        .from(".iv-bar-bottom", { yPercent: 100, duration: 0.6, ease: "power3.out" }, "<");
      if (CHAPTERS.length) tl.from(".iv-below", { y: 12, opacity: 0, duration: 0.5, ease: "power2.out" }, "-=0.3");
    }, root);
    return () => ctx.revert();
  }, []);

  // Arriving via a shared ?video=1 link: bring the card into view (no autoplay: browsers block sound without a click)
  useEffect(() => {
    if (!READY || !deepLink.video || window.location.hash) return;
    const id = setTimeout(() => {
      scrollToTarget(root.current, { center: true });
    }, 150);
    return () => clearTimeout(id);
  }, [deepLink]);

  // While open: lock body scroll (restoring whatever was there before), make the page inert, and give focus back on close.
  useEffect(() => {
    if (!isOpen) return;
    const { body, documentElement } = document;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    body.style.overflow = "hidden";
    lockScroll();
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    const app = document.getElementById("root");
    const prevInert = app?.inert ?? false;
    if (app) app.inert = true;
    const trigger = triggerRef.current;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
      unlockScroll();
      if (app) app.inert = prevInert;
      trigger?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  // Keep the card above the fading backdrop while it morphs back into place
  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(() => setClosing(false), 800);
    return () => clearTimeout(id);
  }, [closing]);

  const openAt = useCallback((start) => {
    setHighlight(false);
    setOpen({ start });
    replaceUrl({ open: true, t: start });
  }, []);

  const close = useCallback(() => {
    setOpen(null);
    setClosing(true);
    replaceUrl({ open: false });
  }, []);

  const onPosterError = useCallback(() => {
    setPosterIndex((i) => i + 1);
  }, []);

  const onPosterLoad = useCallback(() => ScrollTrigger.refresh(), []);

  return (
    <section
      id="intro-video"
      ref={root}
      aria-labelledby="intro-video-title"
      className="relative border-y-[2.5px] border-ink bg-night py-24 text-white dark:border-ink/25 sm:py-32"
    >
      <div className="container-x">
        <header className="iv-head">
          <div className="-rotate-2 inline-block">
            <span className="iv-sticker sticker bg-pink">▶ Feature presentation</span>
          </div>

          <h2
            id="intro-video-title"
            className="mt-6 max-w-4xl font-display text-4xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-6xl"
          >
            {words.map((word, i) => (
              <span key={i}>
                <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <span
                    className={`iv-word inline-block ${
                      i === words.length - 1 ? "text-gradient highlight-lime iv-hl" : ""
                    }`}
                  >
                    {word}
                  </span>
                </span>
                {i < words.length - 1 && " "}
              </span>
            ))}
          </h2>

          <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <p className="iv-fade max-w-xl text-lg leading-relaxed text-white/80">{introVideo.subtitle}</p>
            <ul className="iv-fade flex flex-wrap gap-2.5" aria-label="About this video">
              {READY && introVideo.duration && (
                <li className="sticker bg-yellow">
                  <TbClockHour4 aria-hidden="true" /> {introVideo.duration} min
                </li>
              )}
              <li className="sticker bg-mint">
                <TbMovie aria-hidden="true" /> Documentary
              </li>
              {HAS_CAPTIONS && (
                <li className="sticker bg-paper-2">
                  <TbBadgeCc aria-hidden="true" /> Captions
                </li>
              )}
            </ul>
          </div>
        </header>

        <div className={`relative mt-12 sm:mt-16 dark:drop-shadow-[0_0_24px_rgba(197,248,42,0.15)] ${closing ? "z-[101]" : ""}`}>
          {/* Hand-written note, desktop only */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-11 right-8 hidden rotate-[-4deg] md:block"
          >
            <span className="font-hand text-3xl font-bold text-lime">{READY ? "press play ↓" : "stay tuned ↓"}</span>
          </div>

          <div className="iv-card relative">
            <span aria-hidden="true" className="tape pointer-events-none -left-1 -top-2 z-10 -rotate-[24deg] sm:-left-5" />
            <span aria-hidden="true" className="tape pointer-events-none -bottom-2 -right-1 z-10 -rotate-[24deg] sm:-right-5" />
            <PosterCard
              ready={READY}
              title={introVideo.title}
              poster={poster}
              reduce={reduce}
              highlight={highlight}
              hideFrame={isOpen}
              triggerRef={triggerRef}
              onPlay={() => openAt(highlight ? deepLink.t : 0)}
              onIntent={preconnect}
              onPosterError={onPosterError}
              onPosterLoad={onPosterLoad}
            />
          </div>
        </div>

        {CHAPTERS.length > 0 && (
          <div className="iv-below mt-10">
            <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider text-white/80">Jump to a chapter</p>
            <ChapterList chapters={CHAPTERS} onSelect={openAt} />
          </div>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <VideoTheater
            key="theater"
            parsed={parsed}
            config={introVideo}
            chapters={CHAPTERS}
            poster={poster}
            start={open.start}
            reduce={reduce}
            onClose={close}
            onChapter={openAt}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
