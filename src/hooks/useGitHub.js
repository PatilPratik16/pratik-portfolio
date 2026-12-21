import { useCallback, useEffect, useRef, useState } from "react";
import { fetchGitHubData, hasGitHubData, readCachedGitHubData } from "../lib/github";

/** Minimum gap between manual refreshes. */
export const MANUAL_COOLDOWN_MS = 15_000;

/**
 * Lazily loads GitHub data the first time the returned `ref` element comes near the viewport,
 * so visitors who never scroll that far make zero API requests.
 *
 * Stale-while-revalidate: cached data renders instantly, then refreshes in the background when older
 * than `refreshMinutes`, again when the tab regains focus, or on demand via `refresh()`.
 *
 * Returns { ref, status, data, updatedAt, refreshing, refresh }
 * status: "idle" | "loading" | "ready" | "error"
 */
export default function useGitHub(config) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState({ status: "idle", data: null, updatedAt: null, refreshing: false });
  const dataRef = useRef(null);
  const updatedAtRef = useRef(0);
  const inFlight = useRef(null);
  const enabled = !!config?.enabled;
  const refreshMs = (config?.refreshMinutes ?? 3) * 60_000;

  // 1) Become "visible" once, when the section approaches the viewport
  useEffect(() => {
    if (!enabled || visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [enabled, visible]);

  const revalidate = useCallback(
    (force = false) => {
      if (!enabled) return;
      if (inFlight.current) return; // one request batch at a time
      const age = Date.now() - updatedAtRef.current;
      if (!force && dataRef.current && age < refreshMs) return;
      if (force && dataRef.current && age < MANUAL_COOLDOWN_MS) return; // protect the hourly API limit

      const controller = new AbortController();
      inFlight.current = controller;
      setState((s) => ({ ...s, status: s.data ? s.status : "loading", refreshing: !!s.data }));

      fetchGitHubData(config, controller.signal, dataRef.current)
        .then((data) => {
          if (controller.signal.aborted) return;
          if (hasGitHubData(data)) {
            dataRef.current = data;
            updatedAtRef.current = Date.now();
            setState({ status: "ready", data, updatedAt: updatedAtRef.current, refreshing: false });
          } else {
            // Nothing new; keep whatever is already on screen
            setState((s) => ({ ...s, status: s.data ? "ready" : "error", refreshing: false }));
          }
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setState((s) => ({ ...s, status: s.data ? "ready" : "error", refreshing: false }));
        })
        .finally(() => {
          if (inFlight.current === controller) inFlight.current = null;
        });
    },
    [config, enabled, refreshMs]
  );

  // 2) On first visibility: paint the cache immediately, then revalidate if it's stale
  useEffect(() => {
    if (!enabled || !visible) return;
    const cached = readCachedGitHubData(config.username);
    if (cached && hasGitHubData(cached.data)) {
      dataRef.current = cached.data;
      updatedAtRef.current = cached.savedAt;
      setState({ status: "ready", data: cached.data, updatedAt: cached.savedAt, refreshing: false });
    }
    revalidate(false);
    return () => {
      inFlight.current?.abort();
      inFlight.current = null;
    };
  }, [enabled, visible, config.username, revalidate]);

  // 3) Coming back to the tab (e.g. right after a git push) re-checks if the data is stale
  useEffect(() => {
    if (!enabled || !visible) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") revalidate(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [enabled, visible, revalidate]);

  const refresh = useCallback(() => revalidate(true), [revalidate]);

  return { ref, ...state, refresh };
}
