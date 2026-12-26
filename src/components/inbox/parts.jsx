import { TbLoader2 } from "react-icons/tb";
import { initials } from "../../lib/inbox";

const VARIANTS = {
  primary: "bg-violet text-white hover:bg-violet/90",
  plain: "border border-ink/15 bg-paper-2 text-ink hover:bg-ink/5",
  ghost: "text-ink-soft hover:bg-ink/5 hover:text-ink",
  danger: "bg-red-700 text-white hover:bg-red-800",
};
const STATUS = {
  new: { label: "Unread", dot: "bg-violet" },
  read: { label: "Read", dot: "bg-ink/40" },
  replied: { label: "Replied", dot: "bg-success" },
  archived: { label: "Archived", dot: "bg-orange" },
};
const AVATARS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint", "bg-orange"];

export const fieldCls =
  "min-h-10 w-full rounded-xl border border-ink/15 bg-field text-base text-ink placeholder:text-muted hover:border-ink/30 sm:text-sm";

export function Button({ variant = "plain", busy = false, disabled, className = "", children, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled || busy}
      className={`inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {busy && <TbLoader2 className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Input({ label, id, className = "", ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <input id={id} className={`${fieldCls} px-3.5 py-2.5 ${className}`} {...props} />
    </div>
  );
}

/** Initials on a colour that stays the same for the same person. */
export function Avatar({ name, className = "" }) {
  const sum = [...name].reduce((n, c) => n + c.codePointAt(0), 0);
  return (
    <span
      aria-hidden="true"
      className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-ink ${AVATARS[sum % AVATARS.length]} ${className}`}
    >
      {initials(name)}
    </span>
  );
}

export function StatusBadge({ status }) {
  const { label, dot } = STATUS[status];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink/5 px-2 py-0.5 text-xs font-medium text-ink-soft">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

export function ErrorBox({ children }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-600/30 bg-red-600/10 px-4 py-3 text-sm text-red-800 wrap-anywhere dark:text-red-300"
    >
      {children}
    </div>
  );
}

export function Loading({ label = "Loading…" }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 p-10 text-sm text-muted">
      <TbLoader2 className="animate-spin" aria-hidden="true" /> {label}
    </p>
  );
}
