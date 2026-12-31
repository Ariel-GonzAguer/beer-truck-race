"use client";

import { useEffect, useRef, useState } from "react";

import { pb } from "../lib/pb";
import { IconAlert, IconCheck, IconMail } from "./icons";

type VerifyStatus = "verifying" | "verified" | "error";

/**
 * Confirms the email verification token carried by the verification email
 * link (`/verify?token=...`). Runs the confirmation once, even under Strict
 * Mode double-mounting, and renders the taproom-branded result states.
 *
 * @example
 * <VerifyStatus />
 */
export function VerifyStatus() {
  const [status, setStatus] = useState<VerifyStatus>("verifying");
  const [missingToken, setMissingToken] = useState(false);
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setMissingToken(true);
      setStatus("error");
      return;
    }

    pb.collection("users")
      .confirmVerification(token)
      .then(() => setStatus("verified"))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <main className="card mx-auto flex w-full max-w-md flex-col items-center justify-center gap-5 px-6 py-10 text-center">
      {status === "verifying" && (
        <>
          <span
            aria-hidden
            className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-[var(--brewpub-ground-sink)] text-[var(--brewpub-steel)]"
          >
            <IconMail className="h-7 w-7" />
          </span>
          <p className="text-lg text-[var(--brewpub-steel)]" data-testid="verify-pending">
            Checking the taproom list…
          </p>
        </>
      )}
      {status === "verified" && (
        <>
          <span
            aria-hidden
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(122,186,106,0.14)] text-[var(--brewpub-win)]"
          >
            <IconCheck className="h-7 w-7" />
          </span>
          <p className="chalk text-3xl chalk-write text-[var(--brewpub-win)]">You're on the list</p>
          <p className="max-w-[45ch] text-sm leading-relaxed text-[var(--brewpub-chalk-dim)]">
            Your email is verified. Enter the taproom and pick your race.
          </p>
          <a href="/login" className="btn-primary w-full py-3" data-testid="verify-cta">
            Go to log in
          </a>
        </>
      )}
      {status === "error" && (
        <>
          <span
            aria-hidden
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(238,138,108,0.12)] text-[var(--brewpub-danger)]"
          >
            <IconAlert className="h-7 w-7" />
          </span>
          <p className="chalk text-3xl text-[var(--brewpub-danger)]" data-testid="verify-error">
            {missingToken ? "Missing verification token" : "This link doesn't work anymore"}
          </p>
          <p className="max-w-[45ch] text-sm leading-relaxed text-[var(--brewpub-chalk-dim)]">
            Verification links are single-use and expire after 30 minutes. Ask for a fresh one from
            the log-in page.
          </p>
          <a href="/login" className="btn-primary w-full py-3" data-testid="verify-cta">
            Back to log in
          </a>
        </>
      )}
    </main>
  );
}
