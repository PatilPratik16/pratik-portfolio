import { useEffect, useRef } from "react";

/* Two identical halves so `animate-marquee` (translateX -50%) loops seamlessly. Each half is wider than the card. */
const HOLES = Array.from({ length: 120 });

/** A letterbox bar with a slowly scrolling row of film-strip perforations. Decorative. */
export function LetterboxBar({ position, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 z-20 block h-[8%] overflow-hidden bg-black ${
        position === "top" ? "top-0" : "bottom-0"
      } ${className}`}
    >
      <span className="absolute inset-0 flex items-center">
        <span className="flex w-max animate-marquee motion-reduce:animate-none">
          {HOLES.map((_, i) => (
            <span
              key={i}
              className="mr-[10px] block h-[5px] w-[9px] shrink-0 rounded-[2px] bg-paper/25 sm:h-[8px] sm:w-[13px]"
            />
          ))}
        </span>
      </span>
    </span>
  );
}

const pad = (n) => String(n).padStart(2, "0");
const FPS = 24;
function format(frames) {
  const totalSeconds = Math.floor(frames / FPS);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${pad(h)}:${pad(m)}:${pad(totalSeconds % 60)}:${pad(frames % FPS)}`;
}

/** REC-style timecode. Only ticks while `running`; writes straight to the DOM so it never re-renders React. */
export function Timecode({ running, className = "" }) {
  const textRef = useRef(null);
  const frames = useRef(0);

  useEffect(() => {
    if (!running) return;
    let raf;
    const base = frames.current;
    const startedAt = performance.now();
    const tick = (now) => {
      frames.current = base + Math.floor(((now - startedAt) * FPS) / 1000);
      if (textRef.current) textRef.current.textContent = format(frames.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none inline-flex items-center gap-1.5 rounded-sm bg-black/55 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-white ${className}`}
    >
      <span className={running ? "text-pink" : "text-pink/80"}>●</span>
      <span ref={textRef}>{format(0)}</span>
    </span>
  );
}

/** The rotating "WATCH MY STORY •" ring around the play button. Decorative. */
export function TextRing({ id, label = "WATCH MY STORY • WATCH MY STORY • ", className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      className={`iv-spin pointer-events-none absolute left-1/2 top-1/2 -ml-[64px] -mt-[64px] h-[128px] w-[128px] min-[400px]:-ml-[75px] min-[400px]:-mt-[75px] min-[400px]:h-[150px] min-[400px]:w-[150px] sm:-ml-[92px] sm:-mt-[92px] sm:h-[184px] sm:w-[184px] ${className}`}
    >
      <defs>
        <path id={id} d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
      </defs>
      <text
        className="font-mono"
        fontSize="15"
        fontWeight="700"
        fill="#fff"
        stroke="#111"
        strokeWidth="3"
        paintOrder="stroke"
      >
        <textPath href={`#${id}`} textLength="510" lengthAdjust="spacing">
          {label}
        </textPath>
      </text>
    </svg>
  );
}
