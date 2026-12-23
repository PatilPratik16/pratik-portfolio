import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "../components/ui/Toast";
import { copyEmail } from "../lib/copyEmail";

/** How long (ms) the green "copied" tick stays before the copy icon returns. */
export const COPIED_MS = 2000;

/** Copy the email address; `copied` is true for COPIED_MS after a successful copy (restarts on every copy). */
export function useCopyEmail() {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    const ok = await copyEmail(toast);
    if (!ok) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }, [toast]);

  return { copied, copy };
}
