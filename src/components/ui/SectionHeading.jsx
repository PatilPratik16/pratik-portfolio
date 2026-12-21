import Reveal from "./Reveal";

export default function SectionHeading({ index, eyebrow, title, description, className = "", dark = false }) {
  return (
    <Reveal className={`mb-12 max-w-2xl ${className}`}>
      <p className="mb-5">
        <span className="inline-block -rotate-2">
          <span className="sticker bg-pink">
            {index} / {eyebrow}
          </span>
        </span>
      </p>
      <h2
        className={`font-display text-4xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl ${
          dark ? "text-white" : "text-ink"
        }`}
      >
        {title}
      </h2>
      <svg
        aria-hidden="true"
        className={`pointer-events-none mt-3 h-3 w-[120px] ${dark ? "text-white" : "text-ink"}`}
        viewBox="0 0 120 12"
        fill="none"
      >
        <path
          d="M2 7c8-6 14 4 22 0s14-6 22 0 14 4 22 0 14-6 22 0 14 4 22-1"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {description && (
        <p className={`mt-4 text-base sm:text-lg ${dark ? "text-white" : "text-ink-soft"}`}>{description}</p>
      )}
    </Reveal>
  );
}
