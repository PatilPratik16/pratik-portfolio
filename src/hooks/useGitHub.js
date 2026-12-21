import { useEffect, useRef, useState } from "react";
import { loadGitHubData } from "../lib/github";

/**
 * Lazily loads GitHub data the first time the returned `ref` element comes near the viewport,
 * so visitors who never scroll that far make zero API requests.
 * status: "idle" | "loading" | "ready" | "error"
 */
export default function useGitHub(config) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState({ status: "idle", data: null });

  useEffect(() => {
    if (!config?.enabled || visible) return;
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
  }, [config?.enabled, visible]);

  useEffect(() => {
    if (!config?.enabled || !visible) return;
    const controller = new AbortController();
    setState({ status: "loading", data: null });
    loadGitHubData(config, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const hasAnything = data.profile || data.repos?.length || data.commits?.length;
        setState({ status: hasAnything ? "ready" : "error", data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error", data: null });
      });
    return () => controller.abort();
  }, [config, visible]);

  return { ref, ...state };
}
