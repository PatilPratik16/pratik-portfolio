import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useIsPresent } from "framer-motion";
import { TbArrowUpRight, TbX } from "react-icons/tb";
import { embedUrl, providerName, watchUrl } from "../../lib/video";
import ChapterList from "./ChapterList";
import { FRAME_LAYOUT_ID } from "./PosterCard";

/* 16:9 that fits both 92vw and 80vh (short landscape phones get their width from the height). */
const FRAME_W = "w-[min(1200px,92vw,calc(80vh*16/9))]";
const FOCUSABLE = 'a[href], button:not([disabled]), iframe, video[controls], [tabindex]:not([tabindex="-1"])';
const EASE = [0.22, 1, 0.36, 1];

/** The player itself. Keyed by start time, so a chapter click reloads the embed at that timestamp. */
function Player({ parsed, title, start, poster, captions }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef(null);

  // Pause on close (the element is unmounted too, but pause first so audio stops on the same frame)
  useEffect(() => {
    const video = videoRef.current;
    return () => video?.pause();
  }, []);

  const fade = `absolute inset-0 h-full w-full transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`;

  return (
    <>
      {!loaded && (
        <span role="status" className="absolute inset-0 z-10 grid place-items-center bg-black/55 p-4 text-center">
          <span className="flex flex-col items-center gap-3">
            {failed ? (
              <span className="font-mono text-xs font-bold uppercase text-white">Couldn&apos;t load the video.</span>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="iv-loader block h-10 w-10 rounded-full border-4 border-lime/25 border-t-lime"
                />
                <span className="max-w-[28ch] font-display text-sm font-black uppercase tracking-tight text-white sm:text-base">
                  <span className="sr-only">Loading: </span>
                  {title}
                </span>
              </>
            )}
          </span>
        </span>
      )}
      {parsed.provider === "file" ? (
        <video
          ref={videoRef}
          className={`${fade} bg-black object-contain`}
          controls
          autoPlay
          playsInline
          preload="metadata"
          poster={poster || undefined}
          onLoadedMetadata={(e) => {
            if (start) e.currentTarget.currentTime = start;
          }}
          onLoadedData={() => setLoaded(true)}
          onError={() => setFailed(true)}
        >
          <source src={embedUrl(parsed)} onError={() => setFailed(true)} />
          {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
        </video>
      ) : (
        <iframe
          src={embedUrl(parsed, { start })}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="eager"
          onLoad={() => setLoaded(true)}
          className={fade}
        />
      )}
    </>
  );
}

/**
 * Full-screen theater, portalled to <body>. The frame shares a `layoutId` with the poster card, so it
 * morphs out of it; the player mounts only once that morph has finished, and unmounts as soon as the
 * dialog starts closing so the audio stops immediately.
 */
export default function VideoTheater({ parsed, config, chapters, poster, start, reduce, onClose, onChapter }) {
  const isPresent = useIsPresent();
  const [playerReady, setPlayerReady] = useState(!!reduce);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const titleId = useId();
  const site = providerName(parsed);
  const external = watchUrl(parsed, { start });

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  // Fallback in case the layout animation is skipped (no previous frame to morph from, tab in background…)
  useEffect(() => {
    if (playerReady) return;
    const id = setTimeout(() => setPlayerReady(true), 900);
    return () => clearTimeout(id);
  }, [playerReady]);

  useEffect(() => {
    if (!isPresent) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isPresent, onClose]);

  // Focus trap: sentinels at both ends wrap focus around (this also catches Tab leaving the iframe).
  const focusables = () => [...(dialogRef.current?.querySelectorAll(FOCUSABLE) ?? [])].filter((el) => !el.dataset.sentinel);
  const toFirst = () => focusables()[0]?.focus();
  const toLast = () => focusables().at(-1)?.focus();

  const fade = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } }
    : {
        initial: { opacity: 0, y: -8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, transition: { duration: 0.15 } },
        transition: { duration: 0.35, delay: 0.25, ease: EASE },
      };

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-lenis-prevent
      className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain"
    >
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-night/95"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0.2 : 0.35 }}
      />

      <span tabIndex={0} data-sentinel="start" onFocus={toLast} />

      <div className="pointer-events-none relative flex min-h-full flex-col items-center justify-center gap-4 px-4 py-6 sm:gap-5 sm:py-10">
        <motion.div
          {...fade}
          className={`${FRAME_W} pointer-events-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-3`}
        >
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-lime">▶ Now playing</p>
            <h2
              id={titleId}
              className="font-display text-lg font-black uppercase leading-tight tracking-tight text-white sm:text-2xl"
            >
              {config.title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            {external && (
              <a
                href={external}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md px-2 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-white underline decoration-2 underline-offset-4 hover:text-lime"
              >
                Open on {site}
                <TbArrowUpRight aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="brutal-sm press inline-flex items-center gap-1.5 rounded-md bg-paper-2 px-3 py-2 font-mono text-xs font-bold uppercase text-ink"
            >
              <TbX aria-hidden="true" className="text-base" />
              Close <span aria-hidden="true">· Esc</span>
            </button>
          </div>
        </motion.div>

        <motion.div
          layoutId={reduce ? undefined : FRAME_LAYOUT_ID}
          onLayoutAnimationComplete={() => setPlayerReady(true)}
          initial={reduce ? { opacity: 0 } : false}
          animate={reduce ? { opacity: 1 } : undefined}
          exit={reduce ? { opacity: 0 } : undefined}
          transition={{ duration: reduce ? 0.2 : 0.55, ease: EASE }}
          className={`${FRAME_W} pointer-events-auto relative aspect-video overflow-hidden border-[2.5px] border-ink bg-black`}
          style={{ borderRadius: 12, boxShadow: "10px 10px 0 0 var(--color-lime)" }}
        >
          {poster && (
            <img
              src={poster}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
          )}
          {isPresent && playerReady && (
            <Player key={start} parsed={parsed} title={config.title} start={start} poster={poster} captions={config.captions} />
          )}
          {!reduce && (
            <>
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-20 block bg-black"
                initial={{ height: "8%" }}
                animate={{ height: "0%" }}
                transition={{ delay: 0.75, duration: 0.5, ease: EASE }}
              />
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 block bg-black"
                initial={{ height: "8%" }}
                animate={{ height: "0%" }}
                transition={{ delay: 0.75, duration: 0.5, ease: EASE }}
              />
            </>
          )}
        </motion.div>

        {chapters.length > 0 && (
          <motion.div {...fade} className={`${FRAME_W} pointer-events-auto hidden md:block`}>
            <ChapterList chapters={chapters} onSelect={onChapter} activeStart={start} label="Chapters (theater)" />
          </motion.div>
        )}
      </div>

      <span tabIndex={0} data-sentinel="end" onFocus={toFirst} />
    </div>,
    document.body
  );
}
