"use client";

import { useState, type FormEvent } from "react";

import { useAuthStore } from "../stores/use-auth-store";

/**
 * Login / register form. Single form with a mode toggle; errors from the
 * backend are shown inline.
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
        <h1 className="text-2xl font-black">Signed in</h1>
        <p data-testid="user-name">{user.name}</p>
        <button
          type="button"
          onClick={logout}
          className="rounded bg-amber-400 px-4 py-2 font-semibold text-black"
        >
          Log out
        </button>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-black">Beer Truck Race</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {mode === "register" && (
          <label className="flex flex-col gap-1 text-sm">
            Driver name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="rounded bg-black/40 px-3 py-2"
            />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="rounded bg-black/40 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className="rounded bg-black/40 px-3 py-2"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-300" data-testid="auth-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-amber-400 px-4 py-2 font-semibold text-black disabled:opacity-50"
        >
          {loading ? "Working…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
      <div className="flex items-center gap-4 text-sm">
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="underline opacity-80"
        >
          {mode === "login" ? "No account? Create one" : "Have an account? Log in"}
        </button>
        <button type="button" onClick={() => void refresh()} className="underline opacity-80">
          Refresh session
        </button>
      </div>
    </section>
  );
}
