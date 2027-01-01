import type { Db } from "./db";
import { AppError } from "./errors";
import { MAX_CONTENT_CHARS, MAX_TITLE_CHARS } from "./limits";
import { sanitizeContent } from "./sanitize";
import type { Access, DocumentDetail, DocumentSummary, Share, ShareRole, User } from "./types";

/*
 * All document rules live here. Every function takes the acting user's id and
 * checks access itself, so no route can forget to.
 */

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

interface DocumentRow {
  id: string;
  title: string;
  content: string;
  version: number;
  updated_at: Date | string;
  access: Access;
  owner_name: string;
}

const toIso = (value: Date | string) => new Date(value).toISOString();

function cleanTitle(title: string): string {
  return title.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_CHARS) || "Untitled document";
}

function cleanContent(html: string): string {
  if (html.length > MAX_CONTENT_CHARS) throw new AppError(413, "This document is too large to save.");
  return sanitizeContent(html);
}

/** Loads a document, or answers 404 so strangers can't learn that it exists. */
async function loadForUser(db: Db, userId: string, documentId: string): Promise<DocumentRow> {
  const [row] = UUID.test(documentId)
    ? await db.query<DocumentRow>(
        `SELECT d.id, d.title, d.content, d.version, d.updated_at, o.name AS owner_name,
                CASE WHEN d.owner_id = $2 THEN 'owner' ELSE s.role END AS access
           FROM documents d
           JOIN users o ON o.id = d.owner_id
           LEFT JOIN document_shares s ON s.document_id = d.id AND s.user_id = $2
          WHERE d.id = $1 AND (d.owner_id = $2 OR s.user_id IS NOT NULL)`,
        [documentId, userId],
      )
    : [];
  if (!row) throw new AppError(404, "Document not found, or you don't have access to it.");
  return row;
}

async function requireOwner(db: Db, userId: string, documentId: string): Promise<void> {
  const { access } = await loadForUser(db, userId, documentId);
  if (access !== "owner") throw new AppError(403, "Only the owner can do this.");
}

export async function listDocuments(db: Db, userId: string): Promise<DocumentSummary[]> {
  const rows = await db.query<Omit<DocumentRow, "content" | "version"> & { share_count: number }>(
    `SELECT d.id, d.title, d.updated_at, o.name AS owner_name,
            CASE WHEN d.owner_id = $1 THEN 'owner' ELSE s.role END AS access,
            (SELECT count(*)::int FROM document_shares c WHERE c.document_id = d.id) AS share_count
       FROM documents d
       JOIN users o ON o.id = d.owner_id
       LEFT JOIN document_shares s ON s.document_id = d.id AND s.user_id = $1
      WHERE d.owner_id = $1 OR s.user_id IS NOT NULL
      ORDER BY d.updated_at DESC`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    updatedAt: toIso(row.updated_at),
    access: row.access,
    ownerName: row.owner_name,
    shareCount: row.share_count,
  }));
}

export async function createDocument(
  db: Db,
  userId: string,
  input: { title?: string; content?: string } = {},
): Promise<{ id: string }> {
  const [row] = await db.query<{ id: string }>(
    "INSERT INTO documents (owner_id, title, content) VALUES ($1, $2, $3) RETURNING id",
    [userId, cleanTitle(input.title ?? ""), cleanContent(input.content ?? "")],
  );
  return row;
}

export async function getDocument(db: Db, userId: string, documentId: string): Promise<DocumentDetail> {
  const row = await loadForUser(db, userId, documentId);
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    version: row.version,
    updatedAt: toIso(row.updated_at),
    access: row.access,
    ownerName: row.owner_name,
    shares: row.access === "owner" ? await listShares(db, documentId) : [],
  };
}

/**
 * Saves only if nobody has saved since `baseVersion`. The version check is part
 * of the UPDATE, so two simultaneous saves can't silently overwrite each other.
 */
export async function updateDocument(
  db: Db,
  userId: string,
  documentId: string,
  input: { title: string; content: string; baseVersion: number },
): Promise<{ version: number; updatedAt: string }> {
  const { access } = await loadForUser(db, userId, documentId);
  if (access === "viewer") throw new AppError(403, "You have view-only access to this document.");

  const [row] = await db.query<{ version: number; updated_at: Date | string }>(
    `UPDATE documents SET title = $2, content = $3, version = version + 1, updated_at = now()
      WHERE id = $1 AND version = $4
      RETURNING version, updated_at`,
    [documentId, cleanTitle(input.title), cleanContent(input.content), input.baseVersion],
  );
  if (!row) throw new AppError(409, "This document was changed somewhere else.");
  return { version: row.version, updatedAt: toIso(row.updated_at) };
}

export async function deleteDocument(db: Db, userId: string, documentId: string): Promise<void> {
  await requireOwner(db, userId, documentId);
  await db.query("DELETE FROM documents WHERE id = $1", [documentId]);
}

async function listShares(db: Db, documentId: string): Promise<Share[]> {
  return db.query<Share>(
    `SELECT u.id, u.email, u.name, s.role
       FROM document_shares s JOIN users u ON u.id = s.user_id
      WHERE s.document_id = $1 ORDER BY u.name`,
    [documentId],
  );
}

/** Grants access, or changes the role if the person already has it. */
export async function shareDocument(
  db: Db,
  userId: string,
  documentId: string,
  input: { email: string; role: ShareRole },
): Promise<Share[]> {
  await requireOwner(db, userId, documentId);
  const [target] = await db.query<User>("SELECT id, email, name FROM users WHERE email = $1", [
    input.email.trim().toLowerCase(),
  ]);
  if (!target) throw new AppError(404, "No Folio account uses that email.");
  if (target.id === userId) throw new AppError(422, "You already own this document.");
  await db.query(
    `INSERT INTO document_shares (document_id, user_id, role) VALUES ($1, $2, $3)
     ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
    [documentId, target.id, input.role],
  );
  return listShares(db, documentId);
}

export async function revokeShare(
  db: Db,
  userId: string,
  documentId: string,
  targetUserId: string,
): Promise<Share[]> {
  await requireOwner(db, userId, documentId);
  await db.query("DELETE FROM document_shares WHERE document_id = $1 AND user_id = $2", [
    documentId,
    targetUserId,
  ]);
  return listShares(db, documentId);
}
