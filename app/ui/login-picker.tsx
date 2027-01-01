"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@/lib/types";

export function LoginPicker({ users, signedInAs }: { users: User[]; signedInAs?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function signIn(user: User) {
    setBusy(user.id);
    setError("");
    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not switch accounts.");
      router.push("/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in.");
      setBusy(null);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <Link className="brand-lockup" href="/" aria-label="Folio home">
          <span className="brand-mark" aria-hidden="true">f</span>
          <span>folio</span>
        </Link>
        <p className="eyebrow">{signedInAs ? "SWITCH DEMO ACCOUNT" : "A QUIETER PLACE TO WRITE"}</p>
        <h1>{signedInAs ? "Choose an account" : "Welcome to Folio."}</h1>
        <p className="muted-copy">
          {signedInAs
            ? `You’re signed in as ${signedInAs}. Pick another demo account to try sharing.`
            : "Pick a demo account to open your workspace."}
        </p>
        <div className="account-list">
          {users.map((user, index) => (
            <button
              className="account-choice"
              disabled={busy !== null}
              key={user.id}
              onClick={() => signIn(user)}
              type="button"
            >
              <span className={`avatar avatar-${index + 1}`}>{user.name.charAt(0)}</span>
              <span className="account-details">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </span>
              <span className="account-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <p className="demo-notice">Demo sign-in — no password. These accounts are shared demo identities.</p>
        {signedInAs && <Link className="text-link login-back" href="/">Back to workspace</Link>}
      </section>
      <div className="login-footnote">Small documents. Clear minds.</div>
    </main>
  );
}
