import { useState } from "react";
import { arrival, supabase } from "../../lib/supabase";
import { Button, ErrorBox, Input } from "./parts";

const MIN_PASSWORD = 12;

/** Centred card used by every screen in front of the inbox. */
export function Gate({ title, children }) {
  return (
    <div className="grid min-h-full place-items-center p-5">
      <div className="w-full max-w-md rounded-2xl border border-ink/10 bg-paper-2 p-6 shadow-lg sm:p-8">
        <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(null); // login | reset
  const [error, setError] = useState(arrival.error ? "That reset link has expired or was already used. Request a new one." : "");
  const [notice, setNotice] = useState("");

  const onLogin = async (e) => {
    e.preventDefault();
    setBusy("login");
    setError("");
    setNotice("");
    const { error: failed } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (!failed) return; // the session hook switches the screen
    setBusy(null);
    setError(
      failed.code === "invalid_credentials"
        ? "Wrong email or password."
        : failed.status === 429
          ? "Too many attempts. Please wait a moment."
          : "Could not log in. Please try again."
    );
  };

  const onReset = async () => {
    setError("");
    setNotice("");
    if (!email.trim()) return setError("Enter your email first, then choose Forgot password.");
    setBusy("reset");
    const { error: failed } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/inbox`,
    });
    setBusy(null);
    if (failed) setError("Could not send the reset email. Please try again later.");
    else setNotice("If that account exists, a reset link is on its way.");
  };

  return (
    <Gate title="Private inbox">
      <form onSubmit={onLogin} className="space-y-5">
        <Input label="Email" id="i-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" id="i-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <ErrorBox>{error}</ErrorBox>}
        {notice && <p role="status" className="text-sm text-ink-soft">{notice}</p>}
        <Button type="submit" variant="primary" busy={busy === "login"} disabled={!!busy} className="w-full">
          Log in
        </Button>
        <button type="button" onClick={onReset} disabled={!!busy} className="min-h-10 text-sm text-ink underline disabled:opacity-60">
          {busy === "reset" ? "Sending…" : "Forgot password?"}
        </button>
      </form>
    </Gate>
  );
}

export function NewPasswordForm({ onDone }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) setError(failed.message);
    else onDone();
  };

  return (
    <Gate title="New password">
      <form onSubmit={onSubmit} className="space-y-5">
        <Input
          label={`New password (${MIN_PASSWORD}+ characters)`}
          id="i-new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <ErrorBox>{error}</ErrorBox>}
        <Button type="submit" variant="primary" busy={busy} className="w-full">
          Save password
        </Button>
      </form>
    </Gate>
  );
}
