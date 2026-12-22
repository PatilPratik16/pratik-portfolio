import TechIcon from "../components/ui/TechIcon";

const items = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "GSAP",
  "Framer Motion",
  "Sanity CMS",
  "Butter CMS",
  "Node.js",
  "Express.js",
  "MongoDB",
  "Git",
];

export default function TechMarquee() {
  const row = [...items, ...items];
  return (
    <div aria-hidden="true" className="relative overflow-hidden py-6">
      <div className="-mx-[3%] -rotate-1 border-y-[2.5px] border-ink bg-night py-4">
        <div className="flex w-max animate-marquee items-center gap-8 hover:[animation-play-state:paused]">
          {row.map((t, i) => (
            <span key={i} className="flex items-center gap-8">
              <span className="flex items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold uppercase tracking-tight text-lime">
                <TechIcon name={t} className="text-lime" />
                {t}
              </span>
              <span className="text-pink">✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
