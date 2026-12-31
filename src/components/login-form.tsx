"use client";

import { useState, type FormEvent } from "react";

import { useAuthStore } from "../stores/use-auth-store";
import { IconAlert, IconCheck } from "./icons";

/**
 * Login / register form styled as the taproom door: one dark card, chalk
 * heading, amber actions. Errors name the problem and the recovery, and an
 * unverified account gets a "resend verification email" action.
 *
 * @example
 * <LoginForm />
 */
export function LoginForm() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const unverified = useAuthStore((s) => s.unverified);
  const verificationSent = useAuthStore((s) => s.verificationSent);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const resendVerification = useAuthStore((s) => s.resendVerification);
  const logout = useAuthStore((s) => s.logout);
  const refresh = useAuthStore((s) => s.refresh);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resent, setResent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResent(false);
    if (mode === "login") {
      await login(email, password);
    } else {
      await register(email, password, name);
    }
  };

  const onResend = async () => {
    await resendVerification(email);
    setResent(true);
  };

  const switchMode = () => {
    setMode(mode === "login" ? "register" : "login");
    setResent(false);
  };

  if (user) {
    return (
      <section className="card mx-auto flex w-full max-w-sm flex-col items-center gap-5 p-8 text-center">
        <span
          aria-hidden
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brewpub-win)] text-[var(--brewpub-ink)]"
        >
          <IconCheck className="h-6 w-6" />
        </span>
        <p className="chalk text-3xl chalk-write text-[var(--brewpub-amber)]">
          Welcome back, {user.name}
        </p>
        <button type="button" onClick={logout} className="btn-ghost w-full py-2.5">
          Log out
        </button>
      </section>
    );
  }

  return (
    <section className="card mx-auto flex w-full max-w-sm flex-col gap-6 p-7">
      <header className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl tracking-[0.06em] text-[var(--brewpub-chalk)]">
          {mode === "login" ? "Enter the taproom" : "Join the crew"}
        </h1>
        <p className="text-sm text-[var(--brewpub-chalk-dim)]">
          {mode === "login"
            ? "Your seat at the bar is waiting."
            : "One minute from email to the grid."}
        </p>
      </header>

      {verificationSent ? (
        <div
          className="flex flex-col items-center gap-4 text-center"
          data-testid="verification-sent"
        >
          <p className="chalk text-3xl chalk-write text-[var(--brewpub-amber)]">Check your inbox</p>
          <p className="max-w-[40ch] text-sm leading-relaxed text-[var(--brewpub-chalk-dim)]">
            We sent a verification email to <span className="underline">{email}</span>. Click the
            link inside to verify your account.
          </p>
          <button
            type="button"
            onClick={() => void onResend()}
            className="btn-ghost w-full py-2.5 text-sm"
            data-testid="resend-verification"
          >
            {resent ? "Email sent again" : "Resend email"}
          </button>
          <button type="button" onClick={switchMode} className="link-fine text-sm">
            Back to log in
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {mode === "register" && (
            <label className="field-label">
              Driver name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                className="field"
                placeholder="Herrera"
              />
            </label>
          )}
          <label className="field-label">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="field"
              placeholder="you@crew.gg"
            />
          </label>
          <label className="field-label">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="field"
              placeholder="8+ characters"
            />
          </label>
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[rgba(238,138,108,0.4)] bg-[rgba(238,138,108,0.08)] px-3.5 py-2.5 text-sm leading-snug text-[var(--brewpub-danger)]"
              data-testid="auth-error"
            >
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          {error && unverified && (
            <button
              type="button"
              onClick={() => void onResend()}
              className="self-start rounded-xl border border-[var(--brewpub-amber)] px-4 py-2.5 text-sm font-bold uppercase tracking-wide text-[var(--brewpub-amber)] transition-colors hover:bg-[rgba(245,166,35,0.1)]"
              data-testid="resend-verification"
            >
              Re-send verification email
            </button>
          )}
          {resent && !verificationSent && (
            <p
              className="flex items-center gap-2 text-sm text-[var(--brewpub-win)]"
              data-testid="resent-note"
            >
              <IconCheck className="h-4 w-4" />
              Check your inbox. The link may take a minute to arrive.
            </p>
          )}
          <button type="submit" disabled={loading} className="btn-primary mt-1 w-full py-3">
            {loading ? "Pouring…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
      )}

      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={switchMode} className="link-fine">
          {mode === "login" ? "No account? Join" : "Have an account? Enter"}
        </button>
        <button type="button" onClick={() => void refresh()} className="link-fine">
          Refresh session
        </button>
      </div>
    </section>
  );
}
