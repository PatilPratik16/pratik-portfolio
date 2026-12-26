import { useEffect, useLayoutEffect, useRef } from "react";
import TechIcon from "../ui/TechIcon";
import { approach, nodeAt, ringShape } from "../../lib/orbit";

const SPIN = 0.16; // radians per second
const EDGE = 60; // px kept free around the open ring for its icons and labels
const MAX_RADIUS = 200;

/**
 * The toolkit as rings around a core; the `active` group's ring is open and labelled. Decorative: the list next to
 * it carries the same content. Positions are written straight to the DOM, so frames don't re-render React.
 */
export default function SkillOrbit({ groups, tones, active, spinning, still }) {
  const stage = useRef(null);
  const rings = useRef([]);
  const nodes = useRef([]);
  const spokes = useRef([]);
  const state = useRef({ open: groups.map((_, i) => (i === active ? 1 : 0)), spin: 0, radius: 0 });
  const drawRef = useRef(null);

  useLayoutEffect(() => {
    const draw = () => {
      const { open, spin, radius } = state.current;
      groups.forEach((group, g) => {
        const shape = ringShape({ index: g, count: groups.length, open: open[g], radius });
        const ring = rings.current[g];
        ring.setAttribute("rx", shape.r);
        ring.setAttribute("ry", shape.r * Math.cos(shape.incline));
        ring.setAttribute("transform", `rotate(${(shape.lean * 180) / Math.PI})`);

        const direction = g % 2 ? -1 : 1;
        group.items.forEach((name, n) => {
          const angle = (n / group.items.length) * Math.PI * 2 + direction * spin - shape.lean - Math.PI / 2;
          const { x, y, depth } = nodeAt(shape, angle);
          const near = (depth + 1) / 2;
          const node = nodes.current[g][n];
          const scale = 0.4 + 0.16 * near + open[g] * (0.6 - 0.16 * near);
          node.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
          node.style.opacity = open[g] + (1 - open[g]) * (0.35 + 0.5 * near);
          node.style.zIndex = open[g] > 0.5 ? 30 : depth > 0 ? 20 : 5; // the core sits at 10
          const spoke = spokes.current[g][n];
          spoke.setAttribute("x2", x);
          spoke.setAttribute("y2", y);
          spoke.style.opacity = open[g] * 0.5;
        });
      });
    };
    drawRef.current = draw;

    const el = stage.current;
    const measure = () => {
      state.current.radius = Math.min(Math.min(el.clientWidth, el.clientHeight) / 2 - EDGE, MAX_RADIUS);
      draw();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [groups]);

  // Runs while the rings turn, and otherwise only until the newly opened ring has settled
  useEffect(() => {
    const s = state.current;
    const target = (i) => (i === active ? 1 : 0);
    if (still) {
      s.open = s.open.map((_, i) => target(i));
      drawRef.current();
      return;
    }
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      s.open = s.open.map((v, i) => approach(v, target(i), dt));
      if (spinning) s.spin += dt * SPIN;
      drawRef.current();
      if (spinning || s.open.some((v, i) => v !== target(i))) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, spinning, still]);

  return (
    <div
      ref={stage}
      aria-hidden="true"
      className="relative isolate h-[340px] overflow-hidden sm:h-[440px] lg:h-auto lg:min-h-[500px] lg:flex-1"
      style={{ "--tone": tones[active] }}
    >
      <div className="orbit-floor absolute inset-0" />

      <svg className="absolute left-1/2 top-1/2 overflow-visible" width="1" height="1" fill="none">
        {groups.map((group, g) => (
          <g key={group.group} className="orbit-ring" style={{ "--tone": tones[g] }}>
            <ellipse
              ref={(el) => {
                rings.current[g] = el;
              }}
              strokeWidth={g === active ? 2 : 1}
              strokeOpacity={g === active ? 1 : 0.4}
              className="transition-[stroke-opacity] duration-500"
            />
            {group.items.map((name, n) => (
              <line
                key={name}
                ref={(el) => {
                  (spokes.current[g] ??= [])[n] = el;
                }}
                strokeDasharray="2 6"
              />
            ))}
          </g>
        ))}
      </svg>

      <div className="orbit-core absolute left-1/2 top-1/2 z-10 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-mono text-lg font-bold sm:size-20 sm:text-xl">
        &lt;/&gt;
      </div>

      {groups.map((group, g) =>
        group.items.map((name, n) => (
          <div
            key={name}
            ref={(el) => {
              (nodes.current[g] ??= [])[n] = el;
            }}
            className="orbit-node absolute left-1/2 top-1/2"
            data-open={g === active || undefined}
            style={{ "--tone": tones[g] }}
          >
            <span className="orbit-chip grid size-12 place-items-center rounded-xl text-2xl sm:size-14 sm:text-[28px]">
              <TechIcon name={name} />
            </span>
            <span className="orbit-label absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded px-1 font-mono text-[11px] font-bold sm:text-xs">
              {name}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
