"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { DocumentDetail } from "@/lib/types";
import { ShareDialog } from "./share-dialog";

type Draft = { title: string; content: string };
type SavedDraft = Draft & { version: number };

export function DocumentEditor({ initialDocument }: { initialDocument: DocumentDetail }) {
  const router = useRouter();
  const [accessRemoved, setAccessRemoved] = useState(false);
  const accessRemovedRef = useRef(false);
  const [accessError, setAccessError] = useState("");
  const editable = initialDocument.access !== "viewer" && !accessRemoved;
  const [title, setTitle] = useState(initialDocument.title);
  const titleRef = useRef(initialDocument.title);
  const draftRef = useRef<Draft>({ title: initialDocument.title, content: initialDocument.content });
  const savedRef = useRef<SavedDraft>({
    title: initialDocument.title,
    content: initialDocument.content,
    version: initialDocument.version,
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savePromiseRef = useRef<Promise<boolean> | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [conflicted, setConflicted] = useState(false);
  const [conflictError, setConflictError] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [, setSelectionVersion] = useState(0);

  const isDirty = useCallback(() => (
    draftRef.current.title !== savedRef.current.title
    || draftRef.current.content !== savedRef.current.content
  ), []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({ placeholder: "Start with a thought…" }),
    ],
    content: initialDocument.content,
    editable,
    immediatelyRender: false,
    editorProps: { attributes: { dir: "auto", "aria-label": "Document content" } },
    onUpdate: ({ editor: currentEditor }) => {
      draftRef.current = { title: titleRef.current, content: currentEditor.getHTML() };
      setSaveState("saving");
      scheduleSave();
    },
    onSelectionUpdate: () => setSelectionVersion((current) => current + 1),
    onTransaction: () => setSelectionVersion((current) => current + 1),
  });

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  function scheduleSave() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void saveNow();
    }, 800);
  }

  async function saveNow(): Promise<boolean> {
    if (accessRemovedRef.current) return false;
    if (savePromiseRef.current) {
      const completed = await savePromiseRef.current;
      if (!completed) return false;
      return isDirty() ? saveNow() : true;
    }
    if (!isDirty()) {
      setSaveState("saved");
      return true;
    }

    const request = (async () => {
      setSaveState("saving");
      while (isDirty()) {
        const snapshot = { ...draftRef.current };
        const response = await fetch(`/api/documents/${initialDocument.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...snapshot,
            baseVersion: savedRef.current.version,
          }),
        });
        const result = await response.json();
        if (response.status === 403 || response.status === 404) {
          accessRemovedRef.current = true;
          setAccessRemoved(true);
          setAccessError(result.error || "Access to this document was removed.");
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = null;
          setSaveState("error");
          return false;
        }
        if (response.status === 409) {
          setConflicted(true);
          setSaveState("error");
          return false;
        }
        if (!response.ok) throw new Error(result.error || "Could not save this document.");
        savedRef.current = { ...snapshot, version: result.version };
        if (!isDirty()) setSaveState("saved");
      }
      return true;
    })();

    savePromiseRef.current = request;
    try {
      return await request;
    } catch (reason) {
      console.error(reason);
      setSaveState("error");
      return false;
    } finally {
      savePromiseRef.current = null;
    }
  }

  function updateTitle(value: string) {
    titleRef.current = value;
    setTitle(value);
    draftRef.current = { ...draftRef.current, title: value };
    setSaveState("saving");
    scheduleSave();
  }

  useEffect(() => {
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      if (!isDirty() || accessRemovedRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeLeaving);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isDirty]);

  async function goToDashboard() {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (accessRemovedRef.current || await saveNow()) {
      router.push("/");
      return;
    }
    if (accessRemovedRef.current || window.confirm("Your changes couldn’t be saved. Leave without saving?")) {
      router.push("/");
    }
  }

  async function fetchLatest(): Promise<DocumentDetail | null> {
    try {
      const response = await fetch(`/api/documents/${initialDocument.id}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load the latest version.");
      return result as DocumentDetail;
    } catch (reason) {
      setSaveState("error");
      setConflictError(reason instanceof Error ? reason.message : "Could not load the latest version.");
      return null;
    }
  }

  async function loadLatest() {
    const latest = await fetchLatest();
    if (!latest) return;
    titleRef.current = latest.title;
    setTitle(latest.title);
    draftRef.current = { title: latest.title, content: latest.content };
    savedRef.current = { title: latest.title, content: latest.content, version: latest.version };
    editor?.commands.setContent(latest.content, { emitUpdate: false });
    setConflicted(false);
    setConflictError("");
    setSaveState("saved");
  }

  async function keepMine() {
    const latest = await fetchLatest();
    if (!latest) return;
    savedRef.current = { title: latest.title, content: latest.content, version: latest.version };
    setConflictError("");
    setConflicted(false);
    setSaveState("saving");
    await saveNow();
  }

  const toolbarButton = (
    label: string,
    active: boolean,
    disabled: boolean,
    action: () => void,
    content: ReactNode,
  ) => (
    <button
      aria-label={label}
      aria-pressed={active}
      className={`toolbar-button ${active ? "is-active" : ""}`}
      disabled={disabled}
      key={label}
      onClick={action}
      title={label}
      type="button"
    >{content}</button>
  );

  const roleLabel = accessRemoved || initialDocument.access === "viewer"
    ? "View only"
    : initialDocument.access === "editor" ? "Can edit" : "Owner";

  return (
    <main className="editor-page">
      <header className="editor-topbar">
        <button className="back-to-docs" onClick={goToDashboard} type="button">
          <span aria-hidden="true">←</span><span>All documents</span>
        </button>
        <Link aria-label="Folio home" className="editor-brand" href="/" onClick={(event) => {
          event.preventDefault();
          void goToDashboard();
        }}>
          <span className="brand-mark" aria-hidden="true">f</span>
        </Link>
        <div className="editor-topbar-right">
          {editable && (
            <span className={`save-indicator save-${saveState}`} role="status">
              <span className="save-dot" />
              {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving…" : "Couldn’t save"}
            </span>
          )}
          {editable && initialDocument.access === "owner" && (
            <button className="button button-outline share-open" onClick={() => setShareOpen(true)} type="button">
              <ShareIcon /> Share
            </button>
          )}
          {(accessRemoved || initialDocument.access === "viewer") && <span className="view-only-pill">View only</span>}
        </div>
      </header>

      <div className="editor-workspace">
        {editable && (
          <div className="editor-toolbar" aria-label="Text formatting">
            {toolbarButton("Bold", Boolean(editor?.isActive("bold")), !editor, () => editor?.chain().focus().toggleBold().run(), <strong>B</strong>)}
            {toolbarButton("Italic", Boolean(editor?.isActive("italic")), !editor, () => editor?.chain().focus().toggleItalic().run(), <em>I</em>)}
            {toolbarButton("Underline", Boolean(editor?.isActive("underline")), !editor, () => editor?.chain().focus().toggleUnderline().run(), <span className="toolbar-underline">U</span>)}
            <span className="toolbar-divider" aria-hidden="true" />
            {([1, 2, 3] as const).map((level) => toolbarButton(
              `Heading ${level}`,
              Boolean(editor?.isActive("heading", { level })),
              !editor,
              () => editor?.chain().focus().toggleHeading({ level }).run(),
              <span className={`heading-control heading-${level}`}>H{level}</span>,
            ))}
            <span className="toolbar-divider" aria-hidden="true" />
            {toolbarButton("Bulleted list", Boolean(editor?.isActive("bulletList")), !editor, () => editor?.chain().focus().toggleBulletList().run(), <span className="list-control">•≡</span>)}
            {toolbarButton("Numbered list", Boolean(editor?.isActive("orderedList")), !editor, () => editor?.chain().focus().toggleOrderedList().run(), <span className="list-control">1≡</span>)}
            <span className="toolbar-spacer" />
            {toolbarButton("Undo", false, !editor || !editor.can().chain().focus().undo().run(), () => editor?.chain().focus().undo().run(), <span className="history-control">↶</span>)}
            {toolbarButton("Redo", false, !editor || !editor.can().chain().focus().redo().run(), () => editor?.chain().focus().redo().run(), <span className="history-control">↷</span>)}
          </div>
        )}

        <article className={`paper ${editable ? "" : "paper-readonly"}`}>
          <div className="paper-meta">
            <span className="paper-type">DOCUMENT</span>
            <span className="paper-access">{roleLabel}</span>
          </div>
          {editable ? (
            <input
              aria-label="Document title"
              className="document-title-input"
              dir="auto"
              maxLength={200}
              onChange={(event) => updateTitle(event.target.value)}
              placeholder="Untitled document"
              value={title}
            />
          ) : (
            <h1 className="document-title-readonly" dir="auto">{title}</h1>
          )}
          <div className="paper-rule" />
          <div className="prose-shell">
            <EditorContent editor={editor} />
          </div>
          {editable && <p className="editor-hint">Changes save automatically <span aria-hidden="true">·</span> Formatting: select some text to begin</p>}
          {accessError ? (
            <div className="save-error" role="alert">{accessError}</div>
          ) : saveState === "error" && !conflicted && (
            <div className="save-error" role="alert">
              <span>Your latest changes aren’t saved yet.</span>
              <button className="text-link" onClick={() => void saveNow()} type="button">Retry</button>
            </div>
          )}
        </article>
        <footer className="editor-footer">
          <span>Folio <span aria-hidden="true">·</span> A quiet place to get it down.</span>
          <span>{initialDocument.ownerName}{initialDocument.access === "owner" ? " · yours" : ` · ${initialDocument.access}`}</span>
        </footer>
      </div>

      {conflicted && (
        <div className="dialog-scrim" role="presentation">
          <section aria-labelledby="conflict-title" aria-modal="true" className="conflict-dialog" role="alertdialog">
            <span className="conflict-icon" aria-hidden="true">↗</span>
            <p className="eyebrow">ANOTHER VERSION EXISTS</p>
            <h2 id="conflict-title">Someone saved changes first.</h2>
            <p>Your version is still here. Load their latest changes, or choose to keep yours and replace the saved version.</p>
            {conflictError && <p className="inline-error" role="alert">{conflictError}</p>}
            <div className="conflict-actions">
              <button className="button button-outline" onClick={() => void loadLatest()} type="button">Load latest</button>
              <button className="button button-dark" onClick={() => void keepMine()} type="button">Keep mine</button>
            </div>
          </section>
        </div>
      )}
      {shareOpen && (
        <ShareDialog
          documentId={initialDocument.id}
          initialShares={initialDocument.shares}
          onClose={() => setShareOpen(false)}
        />
      )}
    </main>
  );
}

function ShareIcon() {
  return <svg aria-hidden="true" className="button-icon" viewBox="0 0 20 20" fill="none">
    <path d="M12.5 6.5 15 4m0 0h-4m4 0v4M9 5H6.5A1.5 1.5 0 0 0 5 6.5v7A1.5 1.5 0 0 0 6.5 15h7a1.5 1.5 0 0 0 1.5-1.5V11" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
