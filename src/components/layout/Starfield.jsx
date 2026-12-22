import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/gsap";
import { hexToRgb } from "../../lib/theme";
import useTheme from "../../hooks/useTheme";

/**
 * Lightweight canvas starfield, a replacement for the old 150-DOM-node GSAP particles.
 * Density scales with viewport, pauses when the tab is hidden, and renders static for reduced motion.
 * Star colour follows the theme's ink: faint graphite dots by day, a brighter chalk night sky in dark mode.
 */
export default function Starfield() {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const paint = useRef({ rgb: "17, 17, 17", alpha: 0.35, redraw: null });

  // Swap the colour only: the stars (and their motion) are kept.
  useEffect(() => {
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--color-ink");
    const rgb = hexToRgb(ink) ?? (theme === "dark" ? [243, 236, 221] : [17, 17, 17]);
    paint.current.rgb = rgb.join(", ");
    paint.current.alpha = theme === "dark" ? 0.7 : 0.35;
    paint.current.redraw?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduce = prefersReducedMotion();
    let stars = [];
    let raf;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      // clientWidth, not innerWidth: a canvas sized to innerWidth can hold the mobile layout viewport wide
      w = document.documentElement.clientWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(140, Math.floor((w * h) / 11000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (Math.random() * 1.2 + 0.3) * 0.8,
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.12,
        a: Math.random() * 0.5 + 0.2,
        t: Math.random() * Math.PI * 2,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!reduce) {
          s.x = (s.x + s.vx + w) % w;
          s.y = (s.y + s.vy + h) % h;
          s.t += 0.02;
        }
        const alpha = s.a * (0.65 + 0.35 * Math.sin(s.t));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${paint.current.rgb}, ${alpha * paint.current.alpha})`;
        ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) draw();
    };

    resize();
    draw();
    paint.current.redraw = reduce ? draw : null;
    const onResize = () => {
      resize();
      if (reduce) draw();
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
