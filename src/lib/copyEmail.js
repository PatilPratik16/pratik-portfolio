import { profile } from "../data/portfolio";

export async function copyEmail(toast) {
  try {
    await navigator.clipboard.writeText(profile.email);
    toast("Email copied to clipboard ✓");
  } catch {
    window.location.href = `mailto:${profile.email}`;
  }
}
