import { getDb } from "@/lib/db";
import { createDocument, listDocuments } from "@/lib/documents";
import { respond } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const GET = () =>
  respond(async () => {
    const user = await requireUser();
    return listDocuments(await getDb(), user.id);
  });

export const POST = () =>
  respond(async () => {
    const user = await requireUser();
    return createDocument(await getDb(), user.id);
  }, 201);
