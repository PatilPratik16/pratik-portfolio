import TechIcon from "./TechIcon";

const FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint", "bg-paper-2", "bg-orange"];

/** Pill tag. Pass `index` to get a rotating fill; without it the tag stays plain paper. */
export default function Tag({ name, withIcon = true, index }) {
  const fill = typeof index === "number" ? FILLS[index % FILLS.length] : "bg-paper-2";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold uppercase text-ink ${fill}`}
    >
      {withIcon && <TechIcon name={name} className="text-ink" />}
      {name}
    </span>
  );
}
