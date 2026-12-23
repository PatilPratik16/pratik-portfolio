import { profile } from "../data/portfolio.js";

/**
 * Copy the email address to the clipboard and confirm with a toast.
 * Resolves true when it was copied. If the clipboard is unavailable or refused (old browser, insecure
 * context, permission denied) it opens the visitor's mail app instead and resolves false, so callers
 * only show a "copied" state when the address really is on the clipboard.
 * `env` is for tests: { clipboard, openMail, email }.
 */
export async function copyEmail(toast, env = {}) {
  const email = env.email ?? profile.email;
  const clipboard = "clipboard" in env ? env.clipboard : globalThis.navigator?.clipboard;
  const openMail = env.openMail ?? ((href) => (window.location.href = href));
  try {
    if (!clipboard?.writeText) throw new Error("Clipboard unavailable");
    await clipboard.writeText(email);
    toast?.("Email copied to clipboard ✓");
    return true;
  } catch {
    openMail(`mailto:${email}`);
    return false;
  }
}
