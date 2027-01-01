import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { AppError } from "./errors";
import type { User } from "./types";

const COOKIE = "folio_session";

function sign(userId: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.DATABASE_URL) {
    throw new Error("SESSION_SECRET must be set when DATABASE_URL is set.");
  }
  return createHmac("sha256", secret || "local-development-only").update(userId).digest("hex");
}

/**
 * Demo sign-in: anyone may pick a seeded user, with no password. The signed
 * cookie is real, so a signed-in user can't edit it to become someone else.
 */
export async function startSession(userId: string): Promise<void> {
  const db = await getDb();
  const [user] = await db.query<User>("SELECT id FROM users WHERE id = $1", [userId]);
  if (!user) throw new AppError(404, "Unknown demo account.");
  (await cookies()).set(COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const separator = value.lastIndexOf(".");
  const userId = value.slice(0, separator);
  const given = Buffer.from(value.slice(separator + 1));
  const expected = Buffer.from(sign(userId));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  const db = await getDb();
  const [user] = await db.query<User>("SELECT id, email, name FROM users WHERE id = $1", [userId]);
  return user ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new AppError(401, "Your session has ended. Sign in again.");
  return user;
}

export async function listDemoUsers(): Promise<User[]> {
  return (await getDb()).query<User>("SELECT id, email, name FROM users ORDER BY name");
}
