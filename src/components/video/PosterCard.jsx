import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { TbPlayerPlayFilled } from "react-icons/tb";
import { LetterboxBar, TextRing, Timecode } from "./FilmBits";

export const FRAME_LAYOUT_ID = "intro-video-frame";
const MAGNET = 14;
const clamp = (v) => Math.max(-MAGNET, Math.min(MAGNET, v));

/**
 * The clickable facade. Before the click this is all that exists: a poster image and decoration,
 * no iframe, no third-party script. `hideFrame` unmounts the visual frame while the theater is open
 * so Framer can morph it (shared `layoutId`) into the player and back; the button itself stays put.
 */
export default function PosterCard({
  ready,
  title,
  poster,
  reduce,
  highlight,
  hideFrame,
  triggerRef,
  onPlay,
  onIntent,
  onPosterError,
  onPosterLoad,
}) {
  const [hover, setHover] = useState(false);
  const fine = useRef(false);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 260, damping: 18, mass: 0.4 });

  useEffect(() => {
    fine.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }, []);

  const magnetic = ready && !reduce;

  const onPointerEnter = (e) => {
    onIntent?.();
    if (e.pointerType === "mouse") setHover(true);
  };
  const onPointerMove = (e) => {
    if (!magnetic || e.pointerType !== "mouse" || !fine.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(clamp((e.clientX - (r.left + r.width / 2)) * 0.06));
    my.set(clamp((e.clientY - (r.top + r.height / 2)) * 0.1));
  };
  const onPointerLeave = () => {
    setHover(false);
    mx.set(0);
    my.set(0);
  };

  // Some uploads have no maxres thumbnail: YouTube then serves a 120×90 grey placeholder (sometimes with a 200).
  const onLoad = (e) => {
    const img = e.currentTarget;
    if (img.src.includes("i.ytimg.com") && img.naturalWidth > 0 && img.naturalWidth <= 120) onPosterError?.();
    else onPosterLoad?.();
  };

  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={ready ? onPlay : undefined}
      aria-disabled={ready ? undefined : "true"}
      aria-label={ready ? `Play the documentary: ${title}` : `${title}. Premiering soon, not available yet.`}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onFocus={() => {
        onIntent?.();
        setHover(true);
      }}
      onBlur={() => setHover(false)}
      className={`group relative block aspect-video w-full rounded-xl text-left focus-visible:outline-lime ${
        ready ? "cursor-pointer" : "cursor-not-allowed"
      }`}
    >
      {!hideFrame && (
        <motion.span
          layoutId={reduce ? undefined : FRAME_LAYOUT_ID}
          className="absolute inset-0 block overflow-hidden border-[2.5px] border-ink bg-black"
          style={{ borderRadius: 12, boxShadow: "8px 8px 0 0 var(--color-lime)" }}
        >
          {/* Poster, or a violet placeholder */}
          {poster ? (
            <img
              src={poster}
              alt={title}
              width="1280"
              height="720"
              loading="lazy"
              decoding="async"
              onError={onPosterError}
              onLoad={onLoad}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <span aria-hidden="true" className="grid-bg-on-violet absolute inset-0 block bg-violet" />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 block bg-linear-to-t from-black/75 via-black/15 to-black/45"
          />
          <span aria-hidden="true" className="iv-grain pointer-events-none absolute inset-0 block" />

          <LetterboxBar position="top" className="iv-bar-top" />
          <LetterboxBar position="bottom" className="iv-bar-bottom" />

          <Timecode running={hover && magnetic} className="absolute left-3 top-[calc(8%+10px)] z-10" />

          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[calc(8%+10px)] left-3 z-10 hidden font-mono text-[11px] font-bold uppercase tracking-wider text-white sm:block"
          >
            Reel 01 · Documentary
          </span>

          {!ready && (
            <span className="absolute right-3 top-[calc(8%+10px)] z-10 sticker bg-yellow">Premiering soon</span>
          )}
          {ready && highlight && (
            <span className="iv-pulse absolute right-3 top-[calc(8%+10px)] z-10 sticker bg-lime">▶ Tap to play</span>
          )}

          {/* Play button + rotating ring, centred by a static wrapper (the motion element carries no transform classes) */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <span className="relative grid place-items-center">
              <TextRing id="iv-ring-path" className={ready ? "" : "opacity-60"} />
              <motion.span
                style={magnetic ? { x, y } : undefined}
                className={`relative grid h-[88px] w-[88px] place-items-center rounded-full border-[2.5px] border-ink text-ink shadow-brutal sm:h-[104px] sm:w-[104px] lg:h-[112px] lg:w-[112px] ${
                  ready ? "bg-lime" : "bg-paper-2"
                }`}
              >
                {ready && <span className="iv-pulse absolute inset-0 rounded-full" />}
                <TbPlayerPlayFilled className={`ml-1 text-4xl sm:text-5xl ${ready ? "" : "opacity-40"}`} />
              </motion.span>
            </span>
          </span>
        </motion.span>
      )}
    </button>
  );
}
