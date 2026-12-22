import { useCallback, useSyncExternalStore } from "react";
import { getSnapshot, nextTheme, SERVER_SNAPSHOT, subscribe } from "../lib/theme";
import { changeTheme } from "../lib/themeTransition";

/** Current theme + preference, and actions that animate the switch ("Ink Spill"). */
export default function useTheme() {
  const { theme, preference } = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);

  /** Flip light ↔ dark. Pass the click event (or an element) so the ink spills from there. */
  const toggle = useCallback(
    (source) => changeTheme(nextTheme(getSnapshot().theme), originOf(source)),
    []
  );
  const setPreference = useCallback((pref, source) => changeTheme(pref, originOf(source)), []);

  return { theme, preference, toggle, setPreference };
}

function originOf(source) {
  const el = source?.currentTarget ?? source?.target ?? source;
  if (el && typeof el.getBoundingClientRect === "function") {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return undefined;
}
