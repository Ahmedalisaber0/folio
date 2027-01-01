"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { DocumentSummary, User } from "@/lib/types";
import { MAX_IMPORT_BYTES } from "@/lib/limits";

function documentDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(value));
}

export function Dashboard({
  user,
  initialDocuments,
}: {
  user: User;
  initialDocuments: DocumentSummary[];
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState(initialDocuments);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const owned = documents.filter((document) => document.access === "owner");
  const shared = documents.filter((document) => document.access !== "owner");

  async function createDocument() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/documents", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create a document.");
      router.push(`/docs/${result.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create a document.");
      setBusy(false);
    }
  }

  async function importDocument(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > MAX_IMPORT_BYTES) {
      setError("Files can be up to 2 MB. Choose a smaller file and try again.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/documents/import", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not import this file.");
      router.push(`/docs/${result.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not import this file.");
      setBusy(false);
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function deleteDocument(document: DocumentSummary) {
    if (!window.confirm(`Delete “${document.title}”? This can’t be undone.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/documents/${document.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete this document.");
      setDocuments((current) => current.filter((item) => item.id !== document.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this document.");
    }
  }

  function renderSection(title: string, items: DocumentSummary[], isShared: boolean) {
    return (
      <section className="document-section" aria-labelledby={`${isShared ? "shared" : "owned"}-heading`}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">{isShared ? "IN YOUR INBOX" : "YOUR LIBRARY"}</p>
            <h2 id={`${isShared ? "shared" : "owned"}-heading`}>{title}</h2>
          </div>
          <span className="section-count">{String(items.length).padStart(2, "0")}</span>
        </div>
        {items.length ? (
          <div className="document-grid">
            {items.map((document) => (
              <article className="document-card" key={document.id}>
                <Link className="document-card-link" href={`/docs/${document.id}`}>
                  <span className={`document-icon ${isShared ? "document-icon-shared" : ""}`} aria-hidden="true">
                    <span />
                  </span>
                  <h3>{document.title || "Untitled document"}</h3>
                  <p className="document-owner">
                    {isShared ? `From ${document.ownerName}` : document.shareCount ? `${document.shareCount} ${document.shareCount === 1 ? "person" : "people"} invited` : "Only you"}
                  </p>
                  <span className="document-updated">Edited {documentDate(document.updatedAt)}</span>
                  {isShared && (
                    <span className={`role-pill ${document.access === "editor" ? "role-editor" : ""}`}>
                      {document.access === "editor" ? "Can edit" : "View only"}
                    </span>
                  )}
                </Link>
                {!isShared && (
                  <button
                    className="icon-button card-delete"
                    aria-label={`Delete ${document.title}`}
                    title="Delete document"
                    onClick={() => deleteDocument(document)}
                    type="button"
                  >
                    <TrashIcon />
                  </button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-section">
            <span className="empty-spark" aria-hidden="true">✳</span>
            <p>{isShared ? "Documents shared with you will appear here." : "A blank page can be a good place to start."}</p>
            {!isShared && (
              <button className="text-link" onClick={createDocument} disabled={busy} type="button">
                Create your first document <span aria-hidden="true">↗</span>
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <main className="dashboard-page">
      <header className="topbar">
        <Link className="brand-lockup" href="/" aria-label="Folio home">
          <span className="brand-mark" aria-hidden="true">f</span>
          <span>folio</span>
        </Link>
        <div className="topbar-right">
          <span className="signed-in"><span className="online-dot" />{user.name}</span>
          <Link className="switch-account" href="/login">Switch account</Link>
          <span className="topbar-avatar" aria-hidden="true">{user.name.charAt(0)}</span>
        </div>
      </header>

      <div className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <p className="eyebrow">YOUR SPACE, {user.name.split(" ")[0].toUpperCase()}</p>
            <h1>Make room for<br /><em>good thoughts.</em></h1>
            <p className="welcome-description">A place for your notes, plans, and half-formed ideas.</p>
          </div>
          <div className="dashboard-actions">
            <button className="button button-dark" disabled={busy} onClick={createDocument} type="button">
              <span className="button-plus" aria-hidden="true">+</span> New document
            </button>
            <button className="button button-outline" disabled={busy} onClick={() => fileInput.current?.click()} type="button">
              <UploadIcon /> Import file
            </button>
            <span className="import-hint">.txt, .md or .docx, up to 2 MB</span>
            <input
              accept=".txt,.md,.docx"
              className="visually-hidden"
              onChange={(event) => importDocument(event.currentTarget.files?.[0])}
              ref={fileInput}
              type="file"
            />
          </div>
          <div className="welcome-orbit" aria-hidden="true"><span>✳</span></div>
        </section>
        {error && <p className="notice-error" role="alert">{error}</p>}
        {renderSection("Owned by you", owned, false)}
        {renderSection("Shared with you", shared, true)}
        <footer className="dashboard-footer">
          <span>Folio <span aria-hidden="true">·</span> Keep it simple.</span>
          <span>{documents.length} {documents.length === 1 ? "document" : "documents"} in your space</span>
        </footer>
      </div>
    </main>
  );
}

function UploadIcon() {
  return <svg aria-hidden="true" className="button-icon" viewBox="0 0 20 20" fill="none">
    <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 12.5v3A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function TrashIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="M4.5 6h11m-9.5 0 .6 9h6.8l.6-9M8 6V4.5h4V6m-3 3v3.5m2-3.5v3.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
