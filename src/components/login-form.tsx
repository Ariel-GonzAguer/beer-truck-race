"use client";

import { useState, type FormEvent } from "react";

import { useAuthStore } from "../stores/use-auth-store";

/**
 * Login / register form styled as the taproom door: one dark card, chalk
 * heading, amber actions. Errors name the problem and the recovery.
 *
 * @example
 * <LoginForm />
 */
export function LoginForm() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const logout = useAuthStore((s) => s.logout);
  const refresh = useAuthStore((s) => s.refresh);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await login(email, password);
    } else {
      await register(email, password, name);
    }
  };

  if (user) {
    return (
      <section className="flex flex-col items-center gap-4">
        <p className="chalk text-3xl chalk-write">Welcome back, {user.name}</p>
        <button
          type="button"
          onClick={logout}
          className="rounded bg-[var(--brewpub-amber)] px-5 py-2.5 font-semibold text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5"
        >
          Log out
        </button>
      </section>
    );
  }

  return (
    <section className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-raise)] p-6">
      <h1 className="text-center text-2xl font-bold uppercase tracking-[0.08em] text-[var(--brewpub-chalk)]">
        {mode === "login" ? "Enter the taproom" : "Join the crew"}
      </h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {mode === "register" && (
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-[var(--brewpub-steel)]">Driver name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)] px-3 py-2.5 text-[var(--brewpub-chalk)] placeholder:text-[var(--brewpub-steel-dim)] focus:border-[var(--brewpub-amber)] focus:outline-none"
              placeholder="Herrera"
            />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-[var(--brewpub-steel)]">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)] px-3 py-2.5 text-[var(--brewpub-chalk)] focus:border-[var(--brewpub-amber)] focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-[var(--brewpub-steel)]">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="rounded-lg border border-[var(--brewpub-steel-dim)] bg-[var(--brewpub-ground-sink)] px-3 py-2.5 text-[var(--brewpub-chalk)] focus:border-[var(--brewpub-amber)] focus:outline-none"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-[var(--brewpub-danger)]" data-testid="auth-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[var(--brewpub-amber)] px-4 py-3 font-bold uppercase tracking-wide text-[var(--brewpub-ground)] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          {loading ? "Pouring…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
      <div className="flex items-center justify-between text-sm text-[var(--brewpub-steel)]">
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="underline underline-offset-4 hover:text-[var(--brewpub-chalk)]"
        >
          {mode === "login" ? "No account? Join" : "Have an account? Enter"}
        </button>
        <button
          type="button"
          onClick={() => void refresh()}
          className="hover:text-[var(--brewpub-chalk)]"
        >
          Refresh session
        </button>
      </div>
    </section>
  );
}
