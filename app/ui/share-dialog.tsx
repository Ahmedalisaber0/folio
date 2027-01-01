"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { Share, ShareRole } from "@/lib/types";

export function ShareDialog({
  documentId,
  initialShares,
  onClose,
}: {
  documentId: string;
  initialShares: Share[];
  onClose: () => void;
}) {
  const [shares, setShares] = useState(initialShares);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(url: string, method: "PUT" | "DELETE", body?: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, {
        method,
        ...(body ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        } : {}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update sharing.");
      setShares(result as Share[]);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update sharing.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addPerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await send(`/api/documents/${documentId}/shares`, "PUT", { email, role })) setEmail("");
  }

  return (
    <div className="dialog-scrim" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onClose();
    }}>
      <section aria-labelledby="share-title" aria-modal="true" className="share-dialog" role="dialog">
        <button aria-label="Close sharing dialog" className="dialog-close" onClick={onClose} type="button">×</button>
        <p className="eyebrow">MAKE IT A LITTLE LESS SOLO</p>
        <h2 id="share-title">Share document</h2>
        <p className="dialog-intro">Invite a Folio demo account by email. You can change their access any time.</p>

        <form className="share-form" onSubmit={addPerson}>
          <label className="field-label" htmlFor="share-email">Email address</label>
          <div className="share-form-row">
            <input
              autoComplete="email"
              id="share-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              required
              type="email"
              value={email}
            />
            <select aria-label="New person's role" onChange={(event) => setRole(event.target.value as ShareRole)} value={role}>
              <option value="editor">Can edit</option>
              <option value="viewer">View only</option>
            </select>
          </div>
          <button className="button button-dark share-submit" disabled={busy || !email.trim()} type="submit">
            {busy ? "Updating…" : "Invite"}
          </button>
        </form>

        <div className="share-list-wrap">
          <p className="field-label">People with access <span>{shares.length}</span></p>
          {shares.length ? (
            <ul className="share-list">
              {shares.map((share) => (
                <li className="share-person" key={share.id}>
                  <span className="avatar share-avatar">{share.name.charAt(0)}</span>
                  <span className="share-person-info"><strong>{share.name}</strong><span>{share.email}</span></span>
                  <select
                    aria-label={`Access for ${share.name}`}
                    disabled={busy}
                    onChange={(event) => send(`/api/documents/${documentId}/shares`, "PUT", {
                      email: share.email,
                      role: event.target.value,
                    })}
                    value={share.role}
                  >
                    <option value="editor">Can edit</option>
                    <option value="viewer">View only</option>
                  </select>
                  <button
                    aria-label={`Remove ${share.name}`}
                    className="remove-share"
                    disabled={busy}
                    onClick={() => send(`/api/documents/${documentId}/shares/${share.id}`, "DELETE")}
                    type="button"
                  >Remove</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="shares-empty">It’s just you for now. Add someone above to get started.</p>
          )}
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <button className="button button-outline dialog-done" onClick={onClose} type="button">Done</button>
      </section>
    </div>
  );
}
