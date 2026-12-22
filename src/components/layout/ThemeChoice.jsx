import { useRef } from "react";
import { TbDeviceDesktop, TbMoon, TbSun } from "react-icons/tb";
import useTheme from "../../hooks/useTheme";

const OPTIONS = [
  { value: "light", label: "Light", icon: TbSun },
  { value: "dark", label: "Dark", icon: TbMoon },
  { value: "system", label: "System", icon: TbDeviceDesktop },
];

/** Light · Dark · System segmented control (a radio group with arrow-key navigation and a roving tab stop). */
export default function ThemeChoice({ className = "", label = "Theme" }) {
  const { preference, setPreference } = useTheme();
  const refs = useRef([]);

  const onKeyDown = (e, i) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = null;
    if (step) next = (i + step + OPTIONS.length) % OPTIONS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = OPTIONS.length - 1;
    if (next === null) return;
    e.preventDefault();
    refs.current[next]?.focus();
    setPreference(OPTIONS[next].value, refs.current[next]);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`inline-flex rounded-md border-2 border-ink bg-paper-2 p-0.5 shadow-brutal-sm ${className}`}
    >
      {OPTIONS.map(({ value, label: text, icon: Icon }, i) => {
        const checked = preference === value;
        return (
          <button
            key={value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={(e) => setPreference(value, e)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase ${
              checked ? "bg-inverse text-on-inverse" : "text-ink hover:bg-ink/10"
            }`}
          >
            <Icon aria-hidden="true" className="text-sm" />
            {text}
          </button>
        );
      })}
    </div>
  );
}
